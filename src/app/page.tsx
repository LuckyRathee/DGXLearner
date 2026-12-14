import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";

export default async function Root() {
  const profile = await getProfile();
  redirect(profile ? "/home" : "/courses");
}
