import DOMPurify from "dompurify";

/** Balises autorisées ; même liste que `app/data/rich_text_policy.ts` de l'API (test de parité). */
export const ALLOWED_TAGS = [
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "a",
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "blockquote",
  "h2",
  "h3",
  "span",
];
export const ALLOWED_ATTR = ["href", "target", "rel"];

export function sanitizeHtml(html: string): string {
  if (!html) return "";
  if (typeof window === "undefined") {
    // SSR / no DOM: strip tags as safe fallback
    return html.replace(/<[^>]*>/g, "");
  }
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
  });
  return clean.replace(/<a /g, '<a target="_blank" rel="noopener noreferrer nofollow" ');
}

export function stripHtml(html: string | undefined | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isHtmlEmpty(html: string | undefined | null): boolean {
  if (!html) return true;
  return stripHtml(html).length === 0;
}
