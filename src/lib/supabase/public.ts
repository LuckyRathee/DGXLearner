import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Anonymous Supabase client with no cookies: RLS only returns what any visitor may see
 * (published courses, their modules and item titles). For the sitemap, llms.txt and OG images.
 */
export function createPublicClient() {
  return createClient(env.supabaseUrl(), env.supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
