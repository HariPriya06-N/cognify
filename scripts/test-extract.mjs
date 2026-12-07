import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";

const buffer = await readFile("C:/Users/natuk/Downloads/JavaScript-Study-Guide.pdf");
const pdf = await getDocumentProxy(new Uint8Array(buffer));
const { totalPages, text } = await extractText(pdf, { mergePages: true });

console.log("Pages:", totalPages);
console.log("Characters:", text.length);
console.log(text.slice(0, 500));