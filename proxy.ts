import { NextRequest, NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const loggedIn = (await getUserFromToken(request)) !== null;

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