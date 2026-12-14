"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function updateName(_prev: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireUser();
  const name = String(form.get("full_name") ?? "").trim().slice(0, 80);
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: name || null }).eq("id", profile.id);
  if (error) return { error: "Couldn't save your name. Try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved" };
}
