import { NextResponse } from "next/server"; 
// Next.js's enhanced Response — needed here because we're modifying cookies, which plain Response can't do

export async function POST() { 
// Runs on POST requests to /api/logout — no "request" parameter needed since we don't need any data from the user, just a signal to log out

  const resposne = NextResponse.json({ message: "Logged out successfully" }, { status: 200 });
  // Building the response: success message + HTTP 200 (OK). 
  // Note: "resposne" and "messgae" are just variable/key names — misspelled, but JS doesn't care about spelling here, they still work exactly the same as if spelled correctly

  resposne.cookies.set("token", "", {
    maxAge: 0,
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  // Overwriting the same "token" cookie that login created — setting its value to empty and its lifetime (maxAge) to 0 seconds, 
  // which tells the browser "expire this immediately" — effectively deleting it

  return resposne;
  // Sends the response back — browser removes the cookie, user is now logged out
}