import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Wordmark } from "@/components/ui";
import { AdminNav } from "./admin-nav";
import { initials } from "@/components/account-menu";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · DGXLearner" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  return (
    <div className="flex min-h-dvh flex-wrap bg-paper">
      <aside className="flex min-w-[200px] flex-[1_1_240px] flex-col gap-6 border-r border-line bg-sunken/60 px-3 py-5 md:max-w-[240px] max-md:border-r-0 max-md:border-b">
        <Link href="/admin" className="px-2">
          <Wordmark suffix="Admin" />
        </Link>
        <AdminNav />
        <div className="mt-auto flex flex-col gap-3 px-2 text-small max-md:hidden">
          <Link href="/home" className="text-muted hover:text-ink">View as learner ↗</Link>
          <div className="flex items-center gap-2.5 border-t border-line pt-3">
            <span className="flex size-7 items-center justify-center rounded-full border border-line bg-surface text-[11px] font-medium">
              {initials(profile.full_name, profile.email)}
            </span>
            <span className="flex min-w-0 flex-col leading-[18px]">
              <span className="truncate font-medium">{profile.full_name || profile.email}</span>
              <span className="text-muted">Admin</span>
            </span>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-[999_1_560px] px-5 pt-8 pb-20 sm:px-10">{children}</main>
    </div>
  );
}
