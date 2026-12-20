import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";

// Who is logged in. Reads only the login token, no database call.
export async function GET(request: NextRequest) {
  const decoded = getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authenticated" }, { status: 401 });
  }
  const email = typeof decoded.email === "string" ? decoded.email : "";
  const name = email.split("@")[0] || "there";
  return Response.json({ email, name });
}