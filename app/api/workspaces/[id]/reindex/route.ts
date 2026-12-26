import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { indexStaleNotes } from "@/lib/ingest";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decoded = await getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authorized" }, { status: 401 });
  }

  const workspace = await prisma.workspace.findFirst({ where: { id, userId: decoded.userID } });
  if (!workspace) {
    return Response.json({ message: "Not Found" }, { status: 404 });
  }

  try {
    const indexed = await indexStaleNotes(id);
    return Response.json({ message: "Stale notes indexed", indexed });
  } catch (err) {
    console.error("Reindex failed", id, err);
    return Response.json({ message: "Could not index right now" }, { status: 502 });
  }
}