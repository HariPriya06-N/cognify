import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { indexStaleNotes } from "@/lib/ingest";
import { answerQuestion } from "@/lib/answer-question";
import { saveExchange } from "@/lib/save-exchange";
import { checkAiLimit } from "@/lib/rate-limit";

const MAX_QUESTION_LENGTH = 4000;

export async function POST(request: NextRequest) {
  const decoded = await getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const workspaceId = body?.workspaceId;
  const question = typeof body?.question === "string" ? body.question.trim() : "";

  if (typeof workspaceId !== "string" || !workspaceId || !question) {
    return Response.json({ message: "workspaceId and question are required" }, { status: 400 });
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return Response.json({ message: `Question is too long (maximum ${MAX_QUESTION_LENGTH} characters)` }, { status: 400 });
  }
    const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, userId: decoded.userID },
  });
  if (!workspace) {
    return Response.json({ message: "Not Found" }, { status: 404 });
  }

  const noteId = typeof body?.noteId === "string" ? body.noteId : undefined;
  const resourceId = typeof body?.resourceId === "string" ? body.resourceId : undefined;
  if (noteId && resourceId) {
    return Response.json({ message: "Send noteId or resourceId, not both" }, { status: 400 });
  }
  const conversationId = typeof body?.conversationId === "string" ? body.conversationId : undefined;
  let history: { role: "USER" | "ASSISTANT"; content: string }[] = [];
  if (conversationId) {
    const found = await prisma.aIConversation.findFirst({
      where: { id: conversationId, workspaceId, noteId: noteId ?? null, resourceId: resourceId ?? null },
    });
    if (!found) {
      return Response.json({ message: "Conversation not found" }, { status: 404 });
    }
    history = await prisma.aIMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { role: true, content: true },
    });
    history.reverse();
  }

 
  let currentNote: { id: string; title: string; content: string } | undefined;
  if (noteId) {
    const note = await prisma.note.findFirst({ where: { id: noteId, workspaceId } });
    if (!note) {
      return Response.json({ message: "Note not found" }, { status: 404 });
    }
    currentNote = { id: note.id, title: note.title, content: note.content };
  }

  let resource: { id: string } | undefined;
  if (resourceId) {
    const foundResource = await prisma.resource.findFirst({ where: { id: resourceId, workspaceId } });
    if (!foundResource) {
      return Response.json({ message: "Resource not found" }, { status: 404 });
    }
    resource = { id: foundResource.id };
  }

    if (!(await checkAiLimit(decoded.userID, "ask"))) {
    return Response.json({ message: "You have reached the hourly AI limit. Try again later." }, { status: 429 });
  }

  try {
    await indexStaleNotes(workspaceId);
  } catch (err) {
    console.error("Re-index before answering failed", err);
  }

  try {
     const askedAt = new Date();
    const result = await answerQuestion(workspaceId, question, history, currentNote, resource);

    let savedId: string | null = null;
    try {
      savedId = await saveExchange({ workspaceId, conversationId, noteId, resourceId, question, askedAt, ...result });
    } catch (err) {
      console.error("Could not save the conversation", err);
    }
    return Response.json({ ...result, conversationId: savedId });
  } catch (err) {
    console.error("AI answer failed", err);
    if ((err as { status?: number })?.status === 429) {
      return Response.json({ message: "AI limit reached. Try again in a minute." }, { status: 429 });
    }
    return Response.json({ message: "The AI could not answer right now." }, { status: 502 });
  }
}