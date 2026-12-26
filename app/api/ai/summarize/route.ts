import { NextRequest } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { summarizeText } from "@/lib/summarize";
import { checkAiLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const decoded = await getUserFromToken(request);
  if (!decoded) return Response.json({ message: "Not Authorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const resourceId = typeof body?.resourceId === "string" ? body.resourceId : "";
  const noteId = typeof body?.noteId === "string" ? body.noteId : "";
  if (Boolean(resourceId) === Boolean(noteId)) {
    return Response.json({ message: "Send either resourceId or noteId" }, { status: 400 });
  }

  const owner = { userId: decoded.userID };
  let title: string;
  let text: string;

  if (noteId) {
    const note = await prisma.note.findFirst({ where: { id: noteId, workspace: owner } });
    if (!note) return Response.json({ message: "Not Found" }, { status: 404 });
    title = note.title;
    text = note.content;
  } else {
    const resource = await prisma.resource.findFirst({
      where: { id: resourceId, workspace: owner },
      include: { chunks: { select: { content: true }, orderBy: { chunkIndex: "asc" } } },
    });
    if (!resource) return Response.json({ message: "Not Found" }, { status: 404 });
    title = resource.title;
    text = resource.chunks.map((c) => c.content).join("\n");
  }

  if (!text.trim()) {
    return Response.json({ message: "There is no text to summarize" }, { status: 400 });
  }

    if (!(await checkAiLimit(decoded.userID, "summarize"))) {
    return Response.json({ message: "You have reached the hourly AI limit. Try again later." }, { status: 429 });
  }

  try {
    return Response.json(await summarizeText(title, text));
  } catch (err) {
    console.error("Summarize failed", err);
    const limited = (err as { status?: number })?.status === 429;
    return Response.json(
      { message: limited ? "AI limit reached. Try again later." : "Could not summarize right now." },
      { status: limited ? 429 : 502 },
    );
  }
}