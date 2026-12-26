import { prisma } from "@/lib/prisma";
import { badRequest, checkPassword, cleanEmail, readJson } from "@/lib/validate";
import { createCode } from "@/lib/email-code";
import { sendCodeEmail } from "@/lib/mail";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const email = cleanEmail(body.email);
  if (!email) return badRequest("Enter a valid email address");

  const passwordProblem = checkPassword(body.password, email);
  if (passwordProblem) return badRequest(passwordProblem);

  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });
    if (existing) {
      return Response.json({ message: "Email already registered" }, { status: 409 });
    }

    const code = await createCode(email, "SIGNUP");
    if (!code) {
      return Response.json({ message: "Please wait before asking again. Limit: 5 codes per hour." }, { status: 429 });
    }

    try {
      await sendCodeEmail(email, code, "SIGNUP");
    } catch (error) {
      // The email never left, so remove the code and let the user retry at once
      await prisma.emailCode.deleteMany({ where: { email, purpose: "SIGNUP" } });
      throw error;
    }

    return Response.json({ message: "Code sent" });
  } catch (error) {
    console.error("Send code failed", error);
    return Response.json({ message: "Could not send the code. Try again." }, { status: 502 });
  }
}