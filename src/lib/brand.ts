/**
 * Brand spelling for text that comes from the database (course and blog copy written in the admin).
 *
 * The company is "DGXai" and the product is "DGX Learner". Older rows say "DGXAI" or "DGXLearner"; search
 * engines and AI answer engines treat each spelling as a possibly different name, so public pages, JSON-LD
 * and llms.txt print the current spelling. Words inside URLs and paths (after "/", ".", "@", "-" or "_",
 * e.g. github.com/LuckyRathee/DGXLearner) are left alone. Once the rows are edited this changes nothing.
 * The admin editor reads the raw rows, so it always shows exactly what is stored.
 */
import type { Course, Lesson, Module } from "@/lib/types";

const OLD_SPELLINGS: Array<[RegExp, string]> = [
  [/(?<![\w/.@-])DGXLearner(?![\w/-]|\.\w)/g, "DGX Learner"],
  [/(?<![\w/.@-])DGXAI(?![\w/-]|\.\w)/g, "DGXai"],
];

export function brandText(text: string): string;
export function brandText(text: string | null): string | null;
export function brandText(text: string | null): string | null {
  if (!text) return text;
  let out = text;
  for (const [re, name] of OLD_SPELLINGS) out = out.replace(re, name);
  return out;
}

/** A copy of `row` with the named text fields passed through brandText. */
export function brandFields<T extends object>(row: T, keys: Array<keyof T>): T {
  const copy = { ...row };
  for (const key of keys) {
    const value = copy[key];
    if (typeof value === "string") copy[key] = brandText(value) as T[keyof T];
  }
  return copy;
}

export const brandCourse = <T extends Pick<Course, "title" | "summary" | "description">>(c: T): T =>
  brandFields(c, ["title", "summary", "description"]);
export const brandModule = <T extends Pick<Module, "title" | "description">>(m: T): T => brandFields(m, ["title", "description"]);
export const brandLesson = <T extends Pick<Lesson, "title" | "description">>(l: T): T => brandFields(l, ["title", "description"]);
