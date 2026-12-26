import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { CodePurpose } from "@/app/generated/prisma/client";

const EXPIRES_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_CODES_PER_WINDOW = 5;
const MAX_ATTEMPTS = 5;

function hashCode(code: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing");
  return createHmac("sha256", secret).update(code).digest("hex");
}

// Returns a new code, or null if the user has to wait
export async function createCode(email: string, purpose: CodePurpose) {
  const old = await prisma.emailCode.findUnique({
    where: { email_purpose: { email, purpose } },
  });
  if (old && Date.now() - old.createdAt.getTime() < RESEND_MS) return null;

  const sameHour = old !== null && Date.now() - old.windowStart.getTime() < WINDOW_MS;
  if (sameHour && old.sendCount >= MAX_CODES_PER_WINDOW) return null;

  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const data = {
    codeHash: hashCode(code),
    attempts: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + EXPIRES_MS),
    sendCount: sameHour ? old.sendCount + 1 : 1,
    windowStart: sameHour ? old.windowStart : new Date(),
  };

  if (!old) {
    // If two first requests arrive together, only one can create the row
    const made = await prisma.emailCode.createMany({
      data: [{ email, purpose, ...data }],
      skipDuplicates: true,
    });
    return made.count === 1 ? code : null;
  }

  // Works only if nobody changed the row since we read it
  const updated = await prisma.emailCode.updateMany({
    where: { id: old.id, createdAt: old.createdAt },
    data,
  });
  return updated.count === 1 ? code : null;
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