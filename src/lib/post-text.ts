import { slugify } from "@/lib/slug";

/* Plain helpers for post text, shared by server pages and the admin editor (no "use client", no server-only). */

/** Markdown without its code blocks, so `# comments` in code aren't read as headings. */
function withoutCode(md: string) {
  return md.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, "");
}

/** Visible text of inline Markdown: links keep their label; emphasis and code marks are dropped. */
function plainInline(md: string) {
  return md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim();
}

export function headingId(text: string) {
  return slugify(plainInline(text)) || "section";
}

/** The main (##) sections of a post, for the "On this page" list. */
export function postSections(md: string): Array<{ id: string; title: string }> {
  return [...withoutCode(md.replace(/\r\n/g, "\n")).matchAll(/^##[ \t]+(.+?)[ \t]*#*$/gm)].map((m) => ({
    id: headingId(m[1]),
    title: plainInline(m[1]),
  }));
}

export function wordCount(md: string) {
  return (plainInline(withoutCode(md)).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
}

/** Whole minutes at 200 words a minute. */
export function readingMinutes(md: string) {
  return Math.max(1, Math.round(wordCount(md) / 200));
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export function postDate(iso: string) {
  return dateFmt.format(new Date(iso));
}
