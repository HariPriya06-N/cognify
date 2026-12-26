import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { indexText } from "@/lib/ingest";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decoded = await getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authorized" }, { status: 401 });
  }

  const note = await prisma.note.findFirst({
    where: { id, workspace: { userId: decoded.userID } },
  });
  if (!note) {
    return Response.json({ message: "Not Found" }, { status: 404 });
  }
    const content = note.content.trim();
  const text = content ? `${note.title}. ${content}` : "";
  // Nothing changed since the last indexing? Then there is nothing to embed.
  const latest = await prisma.chunk.findFirst({
    where: { noteId: note.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (latest && latest.createdAt >= note.updatedAt) {
    const existing = await prisma.chunk.count({ where: { noteId: note.id } });
    return Response.json({ message: "Note already indexed", chunks: existing });
  }

  try {
    const chunks = await indexText({ workspaceId: note.workspaceId, noteId: note.id }, text);
    return Response.json({ message: "Note indexed", chunks });
  } catch (err) {
    console.error("Note indexing failed", id, err);
    return Response.json({ message: "Could not index the note right now" }, { status: 502 });
  }
}