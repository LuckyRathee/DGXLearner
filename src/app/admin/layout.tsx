import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { Wordmark } from "@/components/ui";
import { AdminNav } from "./admin-nav";
import { initials } from "@/lib/initials";
import { noIndex } from "@/lib/seo";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · DGX Learner" }, robots: noIndex };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  const avatar = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-[11px] font-medium">
      {initials(profile.full_name, profile.email)}
    </span>
  );

  return (
    <div className="min-h-dvh bg-paper md:grid md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* Phones: top bar plus a sideways-scrolling tab strip. */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/admin">
            <Wordmark suffix="Admin" />
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/home" className="flex h-10 items-center gap-1 rounded-[6px] px-2.5 text-small text-muted hover:bg-sunken hover:text-ink">
              Learner view <ArrowUpRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link href="/account" aria-label="Your account">{avatar}</Link>
          </div>
        </div>
        <AdminNav variant="tabs" />
      </header>

      {/* Tablet and desktop: sticky sidebar. */}
      <aside className="sticky top-0 flex h-dvh flex-col gap-6 border-r border-line bg-sunken/60 px-3 py-5 max-md:hidden">
        <Link href="/admin" className="px-2">
          <Wordmark suffix="Admin" />
        </Link>
        <AdminNav variant="sidebar" />
        <div className="mt-auto flex flex-col gap-3 px-2 text-small">
          <Link href="/home" className="text-muted hover:text-ink">View as learner ↗</Link>
          <div className="flex items-center gap-2.5 border-t border-line pt-3">
            {avatar}
            <span className="flex min-w-0 flex-col leading-[18px]">
              <span className="truncate font-medium">{profile.full_name || profile.email}</span>
              <span className="text-muted">Admin</span>
            </span>
          </div>
        </div>
      </aside>

      <main className="min-w-0 px-4 pt-6 pb-16 sm:px-6 sm:pt-8 lg:px-10 lg:pb-20 2xl:px-14">
        <div className="mx-auto w-full max-w-[1920px]">{children}</div>
      </main>
    </div>
  );
}
