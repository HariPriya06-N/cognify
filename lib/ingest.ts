import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import { prisma } from "@/lib/prisma";
import { chunkText } from "@/lib/chunk-text";
import { embedDocuments } from "@/lib/embed";
import { saveChunks, type Source } from "@/lib/save-chunks";

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}


export async function extractFileText(type: "PDF" | "DOCX" | "TXT", bytes: Uint8Array): Promise<string> {
  if (type === "PDF") return extractPdfText(bytes);
  if (type === "DOCX") {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return value;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export async function indexText(source: Source, text: string): Promise<number> {
  const chunks = chunkText(text);
  const vectors = await embedDocuments(chunks);
  await saveChunks(source, chunks, vectors);
  return chunks.length;
}

export async function indexStaleNotes(workspaceId: string): Promise<number> {
  const notes = await prisma.note.findMany({
    where: { workspaceId },
    select: { id: true, title: true, content: true, updatedAt: true },
  });

  const groups = await prisma.chunk.groupBy({
    by: ["noteId"],
    where: { workspaceId, noteId: { not: null } },
    _max: { createdAt: true },
  });
  const lastIndexed = new Map(groups.map((g) => [g.noteId, g._max.createdAt]));
    let count = 0;
  for (const note of notes) {
    const last = lastIndexed.get(note.id);
    const content = note.content.trim();

    if (!last && !content) continue;
    if (last && last >= note.updatedAt) continue;

    const text = content ? `${note.title}. ${content}` : "";
    await indexText({ workspaceId, noteId: note.id }, text);
    count++;
  }
  return count;
}
