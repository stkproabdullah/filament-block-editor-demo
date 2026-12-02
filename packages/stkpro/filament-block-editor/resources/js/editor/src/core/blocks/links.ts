/**
 * Link and image addresses allowed in content. Everything else (javascript:,
 * data:, vbscript:, protocol-relative //host, ...) is dropped, both when
 * content is saved and again when it is drawn.
 */

const SAFE_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];

/** A safe href, or null. Site paths ("/about") and anchors ("#top") pass. */
export function safeHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > 2048) return null;
  if (value.startsWith("#")) return value;
  if (value.startsWith("/")) {
    // "//host" and "/\host" are other sites in disguise; browsers drop
    // tabs and newlines, so "/\t/host" would be one too.
    if (/[\u0000-\u001f\u007f]/.test(value)) return null;
    return /^\/[/\\]/.test(value) ? null : value;
  }
  // Browsers ignore tabs, newlines and control characters inside a URL
  // ("java\tscript:"), so the scheme is checked without them.
  const compact = value.replace(/[\u0000-\u001f\u007f\s]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact)?.[1]?.toLowerCase();
  if (!scheme || !SAFE_PROTOCOLS.includes(`${scheme}:`)) return null;
  try {
    const url = new URL(compact);
    return SAFE_PROTOCOLS.includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Images in content must come from the media library (/media/...). */
export const MEDIA_SRC_PATTERN =
  /^\/media\/\d{4}\/\d{2}\/[0-9a-f-]{36}(?:-(?:thumb|medium))?\.(?:jpg|png|gif|webp)$/;
