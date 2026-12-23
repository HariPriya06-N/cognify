// "haripriya1906" -> "Haripriya", "hari.priya_19" -> "Hari Priya"
// removes numbers at the start or end of each word, keeps the rest
export function cleanName(raw: string): string {
  const parts = raw
    .split(/[._\-+]+/)
    .map((p) => p.replace(/^\d+|\d+$/g, ""))
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1));
  return parts.length > 0 ? parts.join(" ") : raw; // nothing left? show the original
}