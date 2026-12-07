import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const texts = [
  "title: none | text: A closure is a function that remembers the variables from the place where it was created.",
  "title: none | text: A promise is an object that represents a value that is not ready yet.",
];

const response = await ai.models.embedContent({
  model: "gemini-embedding-2",
  contents: texts.map((t) => ({ parts: [{ text: t }] })),
  config: { outputDimensionality: 768 },
});

console.log("Embeddings returned:", response.embeddings.length);
console.log("Numbers in the first one:", response.embeddings[0].values.length);
console.log("First 5 numbers:", response.embeddings[0].values.slice(0, 5));