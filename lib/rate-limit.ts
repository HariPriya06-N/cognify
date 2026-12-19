import { prisma } from "./prisma";

const LIMIT = 30;
const WINDOW_MS = 60 * 60 * 1000; // one hour

export async function checkAiLimit(userId: string, kind: "ask" | "summarize") {
  const since = new Date(Date.now() - WINDOW_MS);
  await prisma.aIRequest.deleteMany({ where: { userId, createdAt: { lt: since } } }); // expired rows no longer count
  const used = await prisma.aIRequest.count({
    where: { userId, createdAt: { gte: since } },
  });
  if (used >= LIMIT) return false;

  await prisma.aIRequest.create({ data: { userId, kind } });
  return true;
}