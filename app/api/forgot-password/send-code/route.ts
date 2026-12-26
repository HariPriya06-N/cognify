import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { badRequest, cleanEmail, readJson } from "@/lib/validate";
import { createCode } from "@/lib/email-code";
import { sendCodeEmail } from "@/lib/mail";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const email = cleanEmail(body.email);
  if (!email) return badRequest("Enter a valid email address");

  // Runs after the reply is sent, so the reply takes the same time for every email
  after(async () => {
    try {
      const user = await prisma.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
      });
      if (!user) return;

      const code = await createCode(email, "RESET");
      if (code) await sendCodeEmail(user.email, code, "RESET");
    } catch (error) {
      console.error("Reset code failed", error);
    }
  });

  return Response.json({ message: "If that email has an account, a code is on its way" });
}