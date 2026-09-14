import { PrismaClient } from "@/app/generated/prisma/client"; // Prisma Client — tool to talk to the database
import bcrypt from "bcrypt"; // Used to compare submitted password against stored hash
import { PrismaPg } from "@prisma/adapter-pg"; // Adapter needed to connect Prisma to Postgres
import jwt from "jsonwebtoken"; // Used to create (sign) a token proving this user is logged in
import { NextResponse } from "next/server"; // Next.js's enhanced Response — supports .cookies, unlike plain Response

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL }); // Connects using DB URL from .env
const prisma = new PrismaClient({ adapter }); // Reusable object to run queries like .user.findUnique()

export async function POST(request: Request) { // Runs on POST requests to /api/login
  const body = await request.json(); // Parses incoming JSON into a usable JS object
  const { email, password } = body; // Destructuring — pulling email and password out of body

  const user = await prisma.user.findUnique({
    where: { email: email }, // Finds exactly one user row where email matches — works because email is @unique in schema, so there's at most one possible match
  });

  if (!user) {
    return Response.json({ message: "Invalid Email or Password" }, { status: 401 }); // No matching user found — reject with vague message (don't reveal if email exists)
  }

  const passwordMatch = await bcrypt.compare(password, user.password); 
  // Re-hashes the submitted plain password using the same salt embedded in user.password, then compares — returns true/false, never "un-hashes" anything

  if (!passwordMatch) {
    return Response.json({ message: "Invalid Email or password" }, { status: 401 }); // Password didn't match — same vague message as above, for security
  }

  const token = jwt.sign(
    { userID: user.id, email: user.email }, // Payload — the data embedded inside the token, identifying this user
    process.env.JWT_SECRET!, // Secret key used to sign the token, so it can't be forged; ! tells TypeScript "trust me, this exists"
    { expiresIn: "7d" } // Token automatically becomes invalid after 7 days
  );

  const response = NextResponse.json(
    { message: "Successfully Login !!!", email: user.email }, // Response body — success message + email, never the password
    { status: 200 } // HTTP 200 = OK, successful request
  );

  response.cookies.set("token", token, {
    httpOnly: true, // Blocks JavaScript in the browser from reading this cookie — protects against script-based theft (XSS)
    secure: process.env.NODE_ENV === "production", // Only send this cookie over HTTPS — true in production, false locally so it still works on plain HTTP during dev
    maxAge: 7 * 24 * 60 * 60, // Cookie lifetime in seconds (7 days), matching the JWT's own expiry
    path: "/", // Cookie applies across the entire site, not just one route
  });

  return response; // Sends the response back — browser stores the cookie automatically from here on
}





// import { PrismaClient } from "@/app/generated/prisma/client";
// import bcrypt from "bcrypt";
// import { PrismaPg } from "@prisma/adapter-pg";
// import jwt from "jsonwebtoken";
// import { NextResponse } from "next/server";

// const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
// const prisma = new PrismaClient({ adapter });

// export async function POST(request: Request) {
//   const body = await request.json();
//   const { email, password } = body;

//   const user = await prisma.user.findUnique({ //use finduniq to check one coloumn
//     where: { email: email },   //checks email whcih was cominng from browser  with actual db email coloum . 
//   });

//   if(!user){
//     return Response.json({message : "Invalid Email or Password"}, {status : 401})  //if not found then returns message 
//   }

//   const passwordMatch = await  bcrypt.compare (password ,user.password);  //compares the  password from browser with db hased password. by hasing the password whcih was coming from browser.

//   if(!passwordMatch){
//     return Response.json({message :"Invalid Email or password"} , {status : 401}); //if password not match return message . 
//   }

//   const token=jwt.sign(              //creating the token
//     {userID:user.id , email:user.email},     // atttaching the user info id and email
//     process.env.JWT_SECRET!,    //attaching JWT_SECRET 
//     {expiresIn :"7d"}, //token expires in 7 days

//   );

//   const response = NextResponse.json(   //storing Responese in response variable.
//     {message:"Successfully Login !!!",email:user.email},
//     {status:200}
//   );

//   response.cookies.set("token",token,{   //attaching the token to response .
//     httpOnly:true,       //no Javacsript code  can find cookkie in broswer.
//     secure:process.env.NODE_ENV==="production", //use this token in production mode only
//     maxAge:7*24*60*60,     //expires in 7 days told in seconds
//     path: "/" ,    //for all pages , entire website
   
//    });
//   return response;

// }
