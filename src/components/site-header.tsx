import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { LinkButton, Wordmark } from "@/components/ui";
import { NavLink } from "@/components/nav-link";
import { AccountMenu } from "@/components/account-menu";

export async function SiteHeader() {
  const profile = await getProfile();
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-5 sm:gap-10 sm:px-8">
        <Link href={profile ? "/home" : "/courses"} aria-label="DGXLearner home">
          <Wordmark />
        </Link>
        <nav className="flex h-full flex-1 gap-6 sm:gap-7" aria-label="Main">
          {profile ? <NavLink href="/home">Home</NavLink> : null}
          <NavLink href="/courses">Courses</NavLink>
          {profile?.role === "admin" ? <NavLink href="/admin">Admin</NavLink> : null}
        </nav>
        {profile ? (
          <AccountMenu name={profile.full_name} email={profile.email} />
        ) : (
          <LinkButton href="/login" variant="secondary" size="sm">
            Sign in
          </LinkButton>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-5 py-8 text-small text-muted sm:px-8">
        <span>© {new Date().getFullYear()} DGXAI</span>
        <nav className="flex flex-wrap gap-5" aria-label="Legal">
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/refunds" className="hover:text-ink">Refunds</Link>
          <Link href="/contact" className="hover:text-ink">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
