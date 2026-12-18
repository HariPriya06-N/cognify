// Small tools every route uses to check what the user sent.

// Reads the JSON body. Returns null when the body is missing, broken, or not an object.
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

// One shape for "your request is wrong": status 400 and a message.
export function badRequest(message: string) {
  return Response.json({ message }, { status: 400 });
}

// Returns the trimmed text, or null if it is not text or its length is outside min..max.
export function cleanText(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (text.length < min || text.length > max) return null;
  return text;
}