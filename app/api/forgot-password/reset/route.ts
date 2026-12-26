import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { badRequest, checkPassword, cleanEmail, readJson } from "@/lib/validate";
import { verifyCode } from "@/lib/email-code";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const email = cleanEmail(body.email);
  if (!email) return badRequest("Enter a valid email address");

  // Checked first, so a weak password does not use up a code try
  const passwordProblem = checkPassword(body.password, email);
  if (passwordProblem) return badRequest(passwordProblem);

  const code = typeof body.code === "string" ? body.code.trim() : "";

  try {
    if (!/^\d{6}$/.test(code) || !(await verifyCode(email, "RESET", code))) {
      return badRequest("Wrong or expired code");
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });
    if (!user) return badRequest("Wrong or expired code");

    const hashed = await bcrypt.hash(body.password as string, 10);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { password: hashed, emailVerified: true, tokenVersion: { increment: 1 } },
      }),
      prisma.loginAttempt.deleteMany({ where: { email } }),
    ]);

    return Response.json({ message: "Password changed" });
  } catch (error) {
    console.error("Password reset failed", error);
    return Response.json({ message: "Could not reset the password. Try again." }, { status: 500 });
  }
}