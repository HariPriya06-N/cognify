import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt"; // Used to hash passwords before storing them
import { badRequest, checkPassword, cleanEmail, readJson } from "@/lib/validate";
import { verifyCode } from "@/lib/email-code";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const email = cleanEmail(body.email);
  if (!email) return badRequest("Enter a valid email address");

  const passwordProblem = checkPassword(body.password, email);
  if (passwordProblem) return badRequest(passwordProblem);
  const password = body.password as string;

  // Email already used? Capitals are ignored, so Hari@x.com and hari@x.com count as the same.
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  if (existing) {
    return Response.json({ message: "Email already registered" }, { status: 409 });
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code) || !(await verifyCode(email, "SIGNUP", code))) {
    return badRequest("Wrong or expired code");
  }

  const hashedPassword = await bcrypt.hash(password, 10); // never store the raw password

  try {
    const newUser = await prisma.user.create({
      data: { email, password: hashedPassword, emailVerified: true },
    });
    return Response.json(
      { message: "User Created", email: newUser.email }, // never send the password back
      { status: 201 },
    );
  } catch (error) {
    // P2002 = Prisma's code for "unique value already exists" (two signups at the same moment)
    if ((error as { code?: string }).code === "P2002") {
      return Response.json({ message: "Email already registered" }, { status: 409 });
    }
    console.error("Signup failed", error);
    return Response.json({ message: "Could not create the account. Try again." }, { status: 500 });
  }
}





// import { PrismaClient } from "@/app/generated/prisma/client";//Importing prims client  . 
// import { PrismaPg } from "@prisma/adapter-pg";
// import bcrypt from "bcrypt";//importing bycrpt for hassing password
// const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
// const prisma = new PrismaClient({ adapter }); //assigning prismaclient to variable to use it in function

// export async function POST (request :Request){ //creating asych function as it takes time .
//     const body =await request.json()  //geeting json request from frontend and storing in body variable
//     const {email,password}=body;   //destructuring the body and taking email and password from it .
//     const hashedPassword=await bcrypt.hash(password,10);   //taking password and bycripting and storing in variable . storing only bycrypted password not raw. 
//     const newUser= await prisma.user.create({   // creating user in DB.
//         data:{
//             email:email,
//             password:hashedPassword
//         },
//     });

//     return Response.json(   // sending respose of request to frontend .
//        { message: "User Created" , email:newUser.email},  //show only email of user never password
//        {status : 201}    //sucess code 201 which means created . just for HTTP respnese it not show for user.
//     );
    
// }