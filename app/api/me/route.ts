import bcrypt from "bcrypt";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { badRequest, cleanText, readJson } from "@/lib/validate";
import { FILE_TYPES } from "@/lib/file-types";

const notLoggedIn = () => Response.json({ message: "Not Authenticated" }, { status: 401 });

async function findUser(request: NextRequest) {
  const decoded = await getUserFromToken(request);
  if (!decoded) return null;
  return prisma.user.findUnique({ where: { id: decoded.userID } });
}

export async function GET(request: NextRequest) {
  const user = await findUser(request);
  if (!user) return notLoggedIn();
  const name = user.name || user.email.split("@")[0];
  return Response.json({ email: user.email, name });
}

export async function PATCH(request: NextRequest) {
  const user = await findUser(request);
  if (!user) return notLoggedIn();

  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");
  const name = cleanText(body.name, 1, 50);
  if (!name) return badRequest("Name must be 1 to 50 characters");

  await prisma.user.update({ where: { id: user.id }, data: { name } });
  return Response.json({ email: user.email, name });
}

export async function DELETE(request: NextRequest) {
  const user = await findUser(request);
  if (!user) return notLoggedIn();

  const body = await readJson(request);
  if (!body || typeof body.password !== "string") return badRequest("Enter your password");

  // same limit as login: 5 wrong tries in 15 minutes
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const tries = await prisma.loginAttempt.count({ where: { email: user.email, createdAt: { gte: since } } });
  if (tries >= 5) return Response.json({ message: "Too many wrong tries. Try again later." }, { status: 429 });

  if (!(await bcrypt.compare(body.password, user.password))) {
    await prisma.loginAttempt.create({ data: { email: user.email } });
    return Response.json({ message: "Wrong password" }, { status: 403 });
  }

  // remember the file paths before the rows are gone
  const pdfs = await prisma.resource.findMany({
    where: { type: { in: [...FILE_TYPES] }, workspace: { userId: user.id } },
    select: { url: true },
  });

  // all or nothing: workspaces take their notes, resources and chats with them
  await prisma.$transaction([
    prisma.workspace.deleteMany({ where: { userId: user.id } }),
    prisma.loginAttempt.deleteMany({ where: { email: user.email } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);

  if (pdfs.length > 0) {
    const { error } = await supabase.storage.from("resources").remove(pdfs.map((r) => r.url));
    if (error) console.error("Could not remove PDF files for deleted user", user.id, error);
  }

  const response = NextResponse.json({ message: "Account deleted" });
  response.cookies.set("token", "", {
    maxAge: 0,
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  return response;
}