import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decoded = await getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authorized" }, { status: 401 });
  }

  const conversation = await prisma.aIConversation.findFirst({
    where: { id, workspace: { userId: decoded.userID } },
    select: {
      id: true,
      title: true,
      noteId: true,
      resourceId: true,
      messages: {
        orderBy: { createdAt: "asc" },
        select: { role: true, content: true, sources: true },
      },
    },
  });
  if (!conversation) {
    return Response.json({ message: "Not Found" }, { status: 404 });
  }
  return Response.json({ conversation });
}