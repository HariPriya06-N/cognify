import { GoogleGenAI } from "@google/genai";

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]; // main, then backup
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateText(systemInstruction: string, contents: string): Promise<string> {
  let lastError: unknown;

  for (const model of MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({ model, contents, config: { systemInstruction } });
        const text = response.text?.trim();
        if (!text) throw new Error("Gemini returned an empty answer");
        return text;
      } catch (err) {
        if ((err as { status?: number })?.status !== 503) throw err; // only "busy" is retried
        lastError = err;
        console.warn(`${model} is busy (attempt ${attempt})`);
        if (attempt === 1) await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }
  throw lastError;
}