import { PrismaClient } from "@/app/generated/prisma/client"; // Prisma Client — tool to talk to the database
import { PrismaPg } from "@prisma/adapter-pg"; // Adapter needed to connect Prisma to Postgres
import bcrypt from "bcrypt"; // Used to hash passwords before storing them

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL }); // Connects using DB URL from .env
const prisma = new PrismaClient({ adapter }); // Reusable object to run queries like .user.create()

export async function POST(request: Request) { // Runs on POST requests to /api/signup
  const body = await request.json(); // Parses incoming JSON into a usable JS object
  const { email, password } = body; // Destructuring — pulling email and password out of body

  const hashedPassword = await bcrypt.hash(password, 10); // Hashes the plain password (10 = cost factor); never store raw password

  try { 
    // Wrapping the database write in try/catch — if it fails (e.g. duplicate email), 
    // we catch the error instead of letting the whole route crash with an unhandled 500
    const newUser = await prisma.user.create({
      data: {
        email: email, // Value for the email column
        password: hashedPassword, // Value for the password column — hashed, not raw
      },
    });

    return Response.json(
      { message: "User Created", email: newUser.email }, // Success response — never sends back the password
      { status: 201 } // HTTP 201 = Created
    );
  } catch (error) {
    // This runs if prisma.user.create() throws — most commonly, a duplicate email 
    // (since email is @unique in schema.prisma, trying to reuse one violates that constraint)
    return Response.json(
      { message: "Email already registered" }, // Clean, expected error message instead of a crash
      { status: 409 } // HTTP 409 = Conflict — standard code for "this resource already exists"
    );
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