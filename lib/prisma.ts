import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      idleTimeoutMillis: 300_000, // keep an idle connection for 5 minutes (the default is 10 seconds)
    }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

