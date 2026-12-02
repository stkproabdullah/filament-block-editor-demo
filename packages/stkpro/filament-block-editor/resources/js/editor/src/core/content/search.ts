/**
 * Search text folded so that case, Turkish dotted/dotless i and accents do
 * not matter: "İSTANBUL", "istanbul" and "Istanbul" all match, as do
 * "şahin" and "sahin". The same fold is applied to stored text and queries.
 * (SQLite's LIKE is case-insensitive only for ASCII.)
 */
export function foldForSearch(text: string): string {
  return text
    .replace(/[İIıi]/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
