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

// ---- Email and password rules (signup) ----

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd",
  "qwerty123", "qwertyuiop", "abc12345", "abcd1234", "admin123", "welcome1",
  "welcome123", "letmein123", "iloveyou1", "test1234", "hello123", "changeme1",
  "india123", "sunshine1", "football1", "dragon123", "monkey123", "11111111a",
]);

// Returns the cleaned email (trimmed, lowercase) or null if it does not look like an email.
export function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

// Returns a message saying what is wrong with the password, or null if it is fine.
export function checkPassword(password: unknown, email: string): string | null {
  if (typeof password !== "string") return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (Buffer.byteLength(password) > 72) return "Password is too long (maximum 72 characters)";
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password needs at least one letter and one number";
  }
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower) || lower === email.toLowerCase()) {
    return "That password is too easy to guess. Choose another one";
  }
  return null;
}