import { extractFromHtml } from "@extractus/article-extractor";
import { fetchHtmlSafely } from "@/lib/safe-url";

function htmlToText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ") // remove comments like <!--lit-part-->
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ") // remove script and style blocks completely
    .replace(/<[^>]+>/g, " ") // remove every other tag, keep the text between them
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&") // this one must stay last
    .replace(/\s+/g, " ") // many spaces and newlines become one space
    .trim();
}

export async function extractArticleText(url: string): Promise<string> {
 const { html, finalUrl } = await fetchHtmlSafely(url);
const article = await extractFromHtml(html, finalUrl);
  if (!article?.content) return "";
  const body = htmlToText(article.content);
  return article.title ? `${article.title}. ${body}` : body;
}