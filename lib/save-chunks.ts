import { prisma } from "@/lib/prisma";
import { randomUUID } from "node:crypto";

export type Source = { workspaceId: string; resourceId?: string; noteId?: string };

export async function saveChunks(source: Source, chunks: string[], vectors: number[][]) {
  if (chunks.length !== vectors.length) {
    throw new Error("chunks and vectors must have the same length");
  }
  if (Boolean(source.resourceId) === Boolean(source.noteId)) {
    throw new Error("give exactly one of resourceId or noteId");
  }
  const resourceId = source.resourceId ?? null;
  const noteId = source.noteId ?? null;

    await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${resourceId ?? noteId}))`;
      await tx.chunk.deleteMany({ where: resourceId ? { resourceId } : { noteId } });
      for (let i = 0; i < chunks.length; i++) {
        const vector = `[${vectors[i].join(",")}]`;
        await tx.$executeRaw`
          INSERT INTO "Chunk" ("id", "content", "embedding", "chunkIndex", "workspaceId", "resourceId", "noteId")
          VALUES (${randomUUID()}, ${chunks[i]}, ${vector}::vector, ${i}, ${source.workspaceId}, ${resourceId}, ${noteId})
        `;
      }
    },
    { timeout: 30000 },
  );
}