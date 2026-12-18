import { prisma } from "./prisma";
import { embedQuery } from "./embed";

export type FoundChunk = {
  id: string;
  content: string;
  resourceId: string | null;
  noteId: string | null;
  sourceTitle: string;
  distance: number;
};

export async function searchChunks(workspaceId: string, question: string, limit = 5, noteId?: string, resourceId?: string) {
  const vector = JSON.stringify(await embedQuery(question));

  return prisma.$queryRaw<FoundChunk[]>`
    SELECT c.id, c.content, c."resourceId", c."noteId",
           COALESCE(r.title, n.title) AS "sourceTitle",
           c.embedding <=> ${vector}::vector AS distance
    FROM "Chunk" c
    LEFT JOIN "Resource" r ON r.id = c."resourceId"
    LEFT JOIN "Note" n ON n.id = c."noteId"
    WHERE c."workspaceId" = ${workspaceId} AND c.embedding IS NOT NULL
      AND (${noteId ?? null}::text IS NULL OR c."noteId" = ${noteId ?? null})
      AND (${resourceId ?? null}::text IS NULL OR c."resourceId" = ${resourceId ?? null} OR n."resourceId" = ${resourceId ?? null})
    ORDER BY distance
    LIMIT ${limit}
  `;
}