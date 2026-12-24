import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

// true only when the cookie holds a valid HS256 token
function hasValidToken(request: NextRequest) {
  const token = request.cookies.get("token")?.value;
  if (!token) return false;
  try {
    jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const loggedIn = hasValidToken(request);

  // landing page: logged-in users go to the dashboard, others see the landing page
  if (request.nextUrl.pathname === "/") {
    return loggedIn
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }

  // every other protected page: not logged in goes to login
  if (!loggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard/:path*",
    "/resources/:path*",
    "/workspaces/:path*",
    "/notes/:path*",
    "/account/:path*",
  ],
};