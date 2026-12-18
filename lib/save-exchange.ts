import { prisma } from "./prisma";

type Source = {
  number: number;
  chunkId: string;
  title: string;
  resourceId: string | null;
  noteId: string | null;
};

export async function saveExchange(input: {
  workspaceId: string;
  conversationId?: string;
  noteId?: string;
  resourceId?: string;
  question: string;
  askedAt: Date;
  answer: string;
  sources: Source[];
}) {
  const { workspaceId, conversationId, noteId, resourceId, question, askedAt, answer, sources } = input;

  const messages = {
    create: [
      { role: "USER" as const, content: question, citedChunkIds: [], createdAt: askedAt },
      { role: "ASSISTANT" as const, content: answer, citedChunkIds: sources.map((s) => s.chunkId), sources, createdAt: new Date() },
    ],
  };

  const conversation = conversationId
    ? await prisma.aIConversation.update({ where: { id: conversationId }, data: { updatedAt: new Date(), messages } })
    : await prisma.aIConversation.create({ data: { workspaceId, noteId, resourceId, title: question.slice(0, 60), messages } });

  return conversation.id;
}