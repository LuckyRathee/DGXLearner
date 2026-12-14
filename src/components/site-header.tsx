import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { LinkButton, Wordmark, cx } from "@/components/ui";
import { NavLink } from "@/components/nav-link";
import { AccountMenu } from "@/components/account-menu";
import { TabBar } from "@/components/tab-bar";

export async function SiteHeader() {
  const profile = await getProfile();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        {/* Under 360px the "Learner" label is dropped and gaps tighten so the row fits a 320px phone. */}
        <div className="site-container flex h-14 items-center gap-3 min-[360px]:gap-6 sm:h-16 sm:gap-10">
          <Link href={profile ? "/home" : "/courses"} aria-label="DGXLearner home" className="shrink-0 max-[359px]:[&_.label-mono]:hidden">
            <Wordmark />
          </Link>
          {/* Signed-in phones use the bottom tab bar instead of these links. */}
          <nav className={cx("h-full flex-1 gap-6 sm:flex sm:gap-7", profile ? "hidden" : "flex")} aria-label="Main">
            {profile ? <NavLink href="/home">Home</NavLink> : null}
            <NavLink href="/courses">Courses</NavLink>
          </nav>
          {profile ? (
            <div className="ml-auto sm:ml-0">
              <AccountMenu name={profile.full_name} email={profile.email} />
            </div>
          ) : (
            <LinkButton href="/login" variant="secondary" size="sm" className="ml-auto sm:ml-0">
              Sign in
            </LinkButton>
          )}
        </div>
      </header>
    </>
  );
}

/** Rendered last in the layout so its spacer sits below the footer. */
export async function SiteTabBar() {
  const profile = await getProfile();
  return profile ? <TabBar /> : null;
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="site-container flex flex-wrap items-center justify-between gap-3 py-8 text-small text-muted">
        <span>© {new Date().getFullYear()} DGXAI</span>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer">
          <Link href="/about" className="py-1 hover:text-ink">About</Link>
          <Link href="/faq" className="py-1 hover:text-ink">FAQ</Link>
          <Link href="/learn/glossary" className="py-1 hover:text-ink">Glossary</Link>
          <Link href="/terms" className="py-1 hover:text-ink">Terms</Link>
          <Link href="/privacy" className="py-1 hover:text-ink">Privacy</Link>
          <Link href="/refunds" className="py-1 hover:text-ink">Refunds</Link>
          <Link href="/contact" className="py-1 hover:text-ink">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
