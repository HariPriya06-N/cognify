import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const decoded = getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authorized" }, { status: 401 });
  }

  const workspaceId = request.nextUrl.searchParams.get("workspaceId");
  const noteId = request.nextUrl.searchParams.get("noteId");
  if (!workspaceId) {
    return Response.json({ message: "workspaceId is required" }, { status: 400 });
  }

  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, userId: decoded.userID },
  });
  if (!workspace) {
    return Response.json({ message: "Not Found" }, { status: 404 });
  }

  const conversations = await prisma.aIConversation.findMany({
    where: { workspaceId, noteId },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: { id: true, title: true, updatedAt: true },
  });
  return Response.json({ conversations });
}