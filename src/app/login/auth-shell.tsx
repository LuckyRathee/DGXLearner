import Link from "next/link";
import { Wordmark } from "@/components/ui";

/** Shared layout for sign in, create account and password reset: the form on the left, a dark panel from 768px. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col justify-between gap-10 px-5 py-8 sm:gap-12 sm:px-12 sm:py-10">
        <Link href="/" aria-label="DGX Learner home" className="self-start">
          <Wordmark />
        </Link>
        <div className="w-full max-w-[400px] sm:ml-[min(8vw,96px)]">{children}</div>
        <p className="text-small text-muted">
          © DGXai · <Link href="/privacy" className="hover:text-ink">Privacy</Link> ·{" "}
          <Link href="/terms" className="hover:text-ink">Terms</Link> ·{" "}
          <Link href="/contact" className="hover:text-ink">Help</Link>
        </p>
      </div>
      <aside className="flex flex-col justify-end gap-8 bg-theater p-10 text-white max-md:hidden lg:p-12">
        <div className="flex max-w-[440px] flex-col gap-5">
          <span className="h-0.5 w-8 bg-accent" aria-hidden="true" />
          <p className="text-[28px] leading-9 font-medium tracking-[-0.01em]">Short, practical courses from the DGXai team.</p>
          <p className="text-[#a3a39e]">Watch at your pace, test what you learned, and pick up exactly where you stopped.</p>
        </div>
        <div className="flex justify-between border-t border-[#2a2a2c] pt-5">
          <span className="label-mono text-faint">DGX Learner</span>
          <span className="label-mono text-faint">Learn at your pace</span>
        </div>
      </aside>
    </div>
  );
}
