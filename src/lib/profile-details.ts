import { z } from "zod";

/** What a learner does, asked at sign-up. Matches the check on profiles.profession. */
export const PROFESSIONS = [
  { value: "student", label: "Student" },
  { value: "working", label: "Working professional" },
  { value: "self_employed", label: "Self-employed or founder" },
  { value: "job_seeker", label: "Looking for a job" },
  { value: "other", label: "Something else" },
] as const;

export type Profession = (typeof PROFESSIONS)[number]["value"];

export const STUDY_YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year", "Final year", "Recently graduated", "Other"] as const;

export interface ProfileDetails {
  profession: Profession | "";
  institution: string;
  study_program: string;
  study_year: string;
  organization: string;
  job_title: string;
  city: string;
}

export const emptyDetails: ProfileDetails = {
  profession: "",
  institution: "",
  study_program: "",
  study_year: "",
  organization: "",
  job_title: "",
  city: "",
};

export type DetailsErrors = Partial<Record<keyof ProfileDetails, string>>;

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`);

/**
 * Checks the details and returns only the fields that apply to the chosen profession
 * (a student's college, a professional's company), so nothing stale is kept.
 */
export function parseDetails(input: Partial<ProfileDetails>):
  | { ok: true; data: { profession: Profession; institution: string | null; study_program: string | null; study_year: string | null; organization: string | null; job_title: string | null; city: string | null } }
  | { ok: false; errors: DetailsErrors } {
  const errors: DetailsErrors = {};
  const profession = PROFESSIONS.find((p) => p.value === input.profession)?.value;
  if (!profession) errors.profession = "Choose what best describes you.";

  const read = (key: keyof ProfileDetails, max: number, required: string | null) => {
    const r = text(max).safeParse(input[key] ?? "");
    if (!r.success) {
      errors[key] = r.error.issues[0].message;
      return null;
    }
    if (!r.data && required) errors[key] = required;
    return r.data || null;
  };

  const student = profession === "student";
  const employed = profession === "working" || profession === "self_employed";
  const data = {
    profession: profession as Profession,
    institution: student ? read("institution", 120, "Enter your college or school.") : null,
    study_program: student ? read("study_program", 120, "Enter what you're studying.") : null,
    study_year: student ? read("study_year", 40, "Choose your year.") : null,
    organization: employed ? read("organization", 120, profession === "working" ? "Enter where you work." : null) : null,
    job_title: employed ? read("job_title", 120, "Enter your role.") : null,
    city: read("city", 80, null),
  };
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

/** One line for admin lists, e.g. "Student · B.Tech CSE, 2nd year · IIT Delhi". */
export function detailsSummary(p: {
  profession?: string | null;
  institution?: string | null;
  study_program?: string | null;
  study_year?: string | null;
  organization?: string | null;
  job_title?: string | null;
}): string | null {
  const label = PROFESSIONS.find((x) => x.value === p.profession)?.label;
  if (!label) return null;
  if (p.profession === "student") {
    const course = [p.study_program, p.study_year].filter(Boolean).join(", ");
    return [label, course, p.institution].filter(Boolean).join(" · ");
  }
  if (p.profession === "working" || p.profession === "self_employed") {
    const role = [p.job_title, p.organization].filter(Boolean).join(" at ");
    return [label, role].filter(Boolean).join(" · ");
  }
  return label;
}
