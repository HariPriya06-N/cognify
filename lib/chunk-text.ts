const CHUNK_SIZE = 1600; // about 400 tokens
const OVERLAP = 320; // about 80 tokens

export function cleanText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function chunkText(raw: string): string[] {
  const text = cleanText(raw);
  if (!text) return [];

  // 1. split into sentences (the end punctuation stays with the sentence)
  const sentences = text.split(/(?<=[.!?])\s+/);

  // 2. cut any sentence that is longer than a whole chunk
  const pieces: string[] = [];
  for (const s of sentences) {
    const sentence = s.trim();
    if (!sentence) continue;
    if (sentence.length <= CHUNK_SIZE) {
      pieces.push(sentence);
    } else {
      for (let i = 0; i < sentence.length; i += CHUNK_SIZE) {
        pieces.push(sentence.slice(i, i + CHUNK_SIZE));
      }
    }
  }

  // 3. fill chunks with whole sentences, repeating the last ones as overlap
  const chunks: string[] = [];
  let current: string[] = [];
  let length = 0;

  for (const piece of pieces) {
    if (length + piece.length + 1 > CHUNK_SIZE && current.length > 0) {
      chunks.push(current.join(" "));

      const kept: string[] = [];
      let keptLength = 0;
      for (let i = current.length - 1; i >= 0; i--) {
        if (keptLength + current[i].length > OVERLAP) break;
        kept.unshift(current[i]);
        keptLength += current[i].length + 1;
      }
      current = kept;
      length = keptLength;
    }
    current.push(piece);
    length += piece.length + 1;
  }

  if (current.length > 0) chunks.push(current.join(" "));
  return chunks;
}