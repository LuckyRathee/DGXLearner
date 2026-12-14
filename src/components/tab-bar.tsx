"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LibraryBig, UserRound } from "lucide-react";
import { cx } from "@/components/ui";

/** Phone-only bottom navigation for signed-in learners. Hidden from 640px up, where the header nav takes over. */
export function TabBar() {
  const path = usePathname();
  // The lesson player has its own bottom action bar.
  if (/^\/courses\/[^/]+\/[^/]+/.test(path)) return null;

  const tabs = [
    { href: "/home", label: "Home", icon: House },
    { href: "/courses", label: "Courses", icon: LibraryBig },
    { href: "/account", label: "Account", icon: UserRound },
  ];

  return (
    <>
      <div aria-hidden="true" className="h-[calc(60px+env(safe-area-inset-bottom))] sm:hidden" />
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-md sm:hidden"
      >
        <ul className="flex">
          {tabs.map(({ href, label, icon: Icon }) => {
            const active = path === href || path.startsWith(href + "/");
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "relative flex h-[60px] flex-col items-center justify-center gap-1 text-[11px] leading-none",
                    active ? "font-medium text-ink" : "text-muted",
                  )}
                >
                  {active ? <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" aria-hidden="true" /> : null}
                  <Icon className="size-[22px]" strokeWidth={active ? 1.9 : 1.5} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
