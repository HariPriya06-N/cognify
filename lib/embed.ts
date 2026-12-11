import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-embedding-2";
const DIMENSIONS = 768;
const BATCH_SIZE = 10;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function embedBatch(batch: string[]): Promise<number[][]> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await ai.models.embedContent({
        model: MODEL,
        contents: batch.map((t) => ({ parts: [{ text: t }] })),
        config: { outputDimensionality: DIMENSIONS },
      });
      const vectors = (response.embeddings ?? []).map((e) => e.values ?? []);
      if (vectors.length !== batch.length) {
        throw new Error("Gemini returned a different number of embeddings than texts");
      }
      return vectors;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
  throw new Error("embedBatch failed");
}

export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts
      .slice(i, i + BATCH_SIZE)
      .map((t) => `title: none | text: ${t}`);
    const batchVectors = await embedBatch(batch);
    vectors.push(...batchVectors);
  }
  return vectors;
}

export async function embedQuery(question:string):Promise<number[]>{
  const [vector]=await embedBatch([`task:search result|query:${question}`]);
  return vector;
}