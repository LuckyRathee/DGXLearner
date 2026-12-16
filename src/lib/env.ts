function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}. See .env.example.`);
  return value;
}

export const env = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () =>
    required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  supabaseServiceKey: () =>
    required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY),
  /** Not NEXT_PUBLIC_: those are copied into the build, which could carry test keys from this computer to the live site. */
  razorpayKeyId: () => required("RAZORPAY_KEY_ID", process.env.RAZORPAY_KEY_ID),
  razorpayKeySecret: () => required("RAZORPAY_KEY_SECRET", process.env.RAZORPAY_KEY_SECRET),
  /** False until both Razorpay keys are set; paid checkout stays closed until then. */
  razorpayConfigured: () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  razorpayWebhookSecret: () => required("RAZORPAY_WEBHOOK_SECRET", process.env.RAZORPAY_WEBHOOK_SECRET),
  /** Public address. A localhost value is ignored in production builds (e.g. a deploy run from a dev machine). */
  siteUrl: () => {
    const v = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
    if (process.env.NODE_ENV !== "production") return v || "http://localhost:3000";
    return !v || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(v) ? "https://edu.dgxai.in" : v;
  },
};
