/**
 * Course facts the database has no column for yet, keyed by course slug.
 *
 * TODO(owner): review every entry. Each value is taken from the course's own description in
 * Supabase, not invented; if the description changes, update this too. Long term these belong in
 * columns on `courses` (audience, prerequisites, level, language, weekly hours) edited in the admin.
 * A course with no entry here simply doesn't show these sections.
 */
export interface CourseExtras {
  /** "Who this course is for". */
  audience?: string[];
  prerequisites?: string[];
  /** Suggested pace as the course plan states it. Not a measured duration. */
  pace?: string;
  /** e.g. "Beginner", "Intermediate". Shown and used in JSON-LD only when set. */
  level?: string;
  /** Language of the course. Defaults to English. */
  language?: string;
}

export const courseExtras: Record<string, CourseExtras> = {
  "ai-engineer-roadmap-6-weeks": {
    // From the description: "for developers who can already code and want to become AI engineers".
    audience: [
      "Developers who can already code and want to become AI engineers.",
      "Programmers who want a week-by-week plan, with a project to build and push to GitHub each week.",
    ],
    // From the summary ("Go from basic programming…") and Week 1 ("Python for AI").
    prerequisites: [
      "Basic programming: you can already write and run code.",
      "No machine learning background is needed. Week 1 covers the Python that AI work needs (NumPy, notebooks and plotting).",
    ],
    // From the description: "Plan for about 10 to 14 hours a week."
    pace: "About 10 to 14 hours a week for 6 weeks",
    // TODO(owner): level is not stated in the description. Set e.g. "Intermediate" if you want it shown.
    // TODO(owner): confirm the language. Some embedded videos (e.g. CampusX) may be in Hindi; if so, set
    // language: "English and Hindi".
  },
};

export function extrasFor(slug: string): CourseExtras | null {
  return courseExtras[slug] ?? null;
}
