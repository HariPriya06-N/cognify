import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { indexText } from "@/lib/ingest";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decoded = getUserFromToken(request);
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
  const chunks = await indexText({ workspaceId: note.workspaceId, noteId: note.id }, text);

  return Response.json({ message: "Note indexed", chunks });
}