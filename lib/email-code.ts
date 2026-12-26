import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { CodePurpose } from "@/app/generated/prisma/client";

const EXPIRES_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

function hashCode(code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing");
  return createHmac("sha256", secret).update(code).digest("hex");
}

// Returns a new code, or null if one was made less than 60 seconds ago
export async function createCode(email: string, purpose: CodePurpose) {
  const key = { email_purpose: { email, purpose } };
  const old = await prisma.emailCode.findUnique({ where: key });
  if (old && Date.now() - old.createdAt.getTime() < RESEND_MS) return null;

  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(code),
    attempts: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + EXPIRES_MS),
  };

  await prisma.emailCode.upsert({
    where: key,
    update: data,
    create: { email, purpose, ...data },
  });
  return code;
}

// Returns true only once, for the right code, in time
export async function verifyCode(email: string, purpose: CodePurpose, code: string) {
  // Count the try first, so many requests at once cannot skip the limit
  const counted = await prisma.emailCode.updateMany({
    where: { email, purpose, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) return false;

  const row = await prisma.emailCode.findUnique({
    where: { email_purpose: { email, purpose } },
  });
  if (!row) return false;

  const match = timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(hashCode(code)));
  if (!match) return false;

  const used = await prisma.emailCode.deleteMany({ where: { id: row.id, codeHash: row.codeHash } });
  return used.count === 1;
}