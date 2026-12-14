import { z } from "zod";

/** Shown under password fields; matches passwordSchema and Supabase's own password rules. */
export const PASSWORD_RULES = "At least 8 characters, with a letter and a number.";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");
