import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt"; // Used to compare submitted password against stored hash
import jwt from "jsonwebtoken"; // Used to create (sign) a token proving this user is logged in
import { NextResponse } from "next/server"; // supports .cookies, unlike plain Response
import { badRequest, readJson } from "@/lib/validate";

// A real hash of a made-up password. When the email is unknown we compare against this,
// so "wrong email" takes as long as "wrong password" and the speed gives nothing away.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const MAX_FAILED_LOGINS = 5; // wrong passwords allowed...
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // ...within this time (15 minutes)

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || email.length > 254 || password.length > 200) {
    return badRequest("Email and password are required");
  }

  // Too many wrong passwords for this email lately? Refuse before doing any work.
  // This counts by email whether or not the account exists, so the lock reveals nothing.
  const emailKey = email.toLowerCase();
  // Old failures no longer count, so remove this email's expired rows (keeps the table small).
  await prisma.loginAttempt.deleteMany({
    where: { email: emailKey, createdAt: { lt: new Date(Date.now() - LOGIN_WINDOW_MS) } },
  });
  const recentFailures = await prisma.loginAttempt.count({
    where: { email: emailKey, createdAt: { gte: new Date(Date.now() - LOGIN_WINDOW_MS) } },
  });
  if (recentFailures >= MAX_FAILED_LOGINS) {
    return Response.json(
      { message: "Too many failed attempts. Try again in 15 minutes." },
      { status: 429 },
    );
  }

  // Capitals in the email are ignored, so accounts made before we lowercased emails still work.
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });

  // Always run bcrypt, even when there is no user (see DUMMY_HASH above).
  const passwordMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatch) {
    await prisma.loginAttempt.create({ data: { email: emailKey } }); // remember this failure
    // One message for both cases, so nobody can find out which emails have accounts.
    return Response.json({ message: "Invalid email or password" }, { status: 401 });
  }

  await prisma.loginAttempt.deleteMany({ where: { email: emailKey } }); // a good login clears the count

  const token = jwt.sign(
    { userID: user.id, email: user.email, tokenVersion: user.tokenVersion }, // Payload — the data embedded inside the token, identifying this user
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
    sameSite: "lax", // The browser does not send this cookie with requests started by other websites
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
