import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { LinkButton, Wordmark, cx } from "@/components/ui";
import { NavLink } from "@/components/nav-link";
import { AccountMenu } from "@/components/account-menu";
import { TabBar } from "@/components/tab-bar";
import { PARENT_NAME, PARENT_ORG, PARENT_TAGLINE } from "@/lib/seo";

export async function SiteHeader() {
  const profile = await getProfile();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md">
        {/* Phones under 430px drop the "Learner" label, and under 360px the gaps tighten, so the row fits down to 320px. */}
        <div className="site-container flex h-14 items-center gap-2 min-[360px]:gap-6 sm:h-16 sm:gap-10">
          <Link href={profile ? "/home" : "/"} aria-label="DGX Learner home" className="shrink-0 max-[429px]:[&_.label-mono]:hidden">
            <Wordmark />
          </Link>
          {/* Signed-in phones use the bottom tab bar instead of these links. */}
          <nav className={cx("h-full flex-1 gap-3 min-[360px]:gap-6 sm:flex sm:gap-7", profile ? "hidden" : "flex")} aria-label="Main">
            {profile ? <NavLink href="/home">Home</NavLink> : null}
            <NavLink href="/courses">Courses</NavLink>
            <NavLink href="/blog">Blog</NavLink>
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

const footerGroups = [
  { title: "Learn", links: [["Courses", "/courses"], ["Blog", "/blog"], ["AI glossary", "/learn/glossary"]] },
  { title: "DGX Learner", links: [["About", "/about"], ["FAQ", "/faq"], ["Contact", "/contact"]] },
  { title: "Policies", links: [["Terms", "/terms"], ["Privacy", "/privacy"], ["Refunds", "/refunds"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="site-container flex flex-wrap justify-between gap-x-16 gap-y-8 py-10 text-small text-muted">
        <div className="flex max-w-[36ch] flex-col gap-2 max-sm:w-full">
          <span className="text-ink"><Wordmark /></span>
          <p>Practical tech courses for learners in India.</p>
          <p>
            Part of{" "}
            <a href={PARENT_ORG.url} className="text-ink underline underline-offset-2 hover:text-accent-text">
              {PARENT_NAME} — {PARENT_TAGLINE}
            </a>
          </p>
          <p>© {new Date().getFullYear()} {PARENT_NAME}</p>
        </div>
        <nav className="grid grid-cols-3 gap-x-8 max-sm:w-full sm:gap-x-16" aria-label="Footer">
          {footerGroups.map((g) => (
            <div key={g.title} className="flex min-w-0 flex-col gap-1">
              <p className="pb-1 font-medium text-ink">{g.title}</p>
              {g.links.map(([label, href]) => (
                <Link key={href} href={href} className="py-1 hover:text-ink">{label}</Link>
              ))}
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
