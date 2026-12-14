import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-wrap">
      <div className="flex min-w-[320px] flex-[1_1_480px] flex-col justify-between gap-12 px-6 py-10 sm:px-12">
        <Link href="/" aria-label="DGXLearner home">
          <Wordmark />
        </Link>
        <div className="w-full max-w-[400px] sm:ml-[min(8vw,96px)]">
          <LoginForm next={next ?? null} linkError={error === "link"} />
        </div>
        <p className="text-small text-muted">
          © DGXAI · <Link href="/privacy" className="hover:text-ink">Privacy</Link> ·{" "}
          <Link href="/terms" className="hover:text-ink">Terms</Link> ·{" "}
          <Link href="/contact" className="hover:text-ink">Help</Link>
        </p>
      </div>
      <aside className="flex flex-[1_1_480px] flex-col justify-end gap-8 bg-theater p-12 text-white max-md:hidden">
        <div className="flex max-w-[440px] flex-col gap-5">
          <span className="h-0.5 w-8 bg-accent" aria-hidden="true" />
          <p className="text-[28px] leading-9 font-medium tracking-[-0.01em]">
            Short, practical courses from the DGXAI team.
          </p>
          <p className="text-[#a3a39e]">Watch at your pace. Mark each lesson done. Pick up exactly where you stopped.</p>
        </div>
        <div className="flex justify-between border-t border-[#2a2a2c] pt-5">
          <span className="label-mono text-faint">DGXLearner</span>
          <span className="label-mono text-faint">Learner · Admin</span>
        </div>
      </aside>
    </div>
  );
}
