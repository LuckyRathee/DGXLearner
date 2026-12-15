"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, MonitorPlay, Newspaper, ReceiptIndianRupee, TicketPercent, Users } from "lucide-react";
import { cx } from "@/components/ui";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/courses", label: "Courses", icon: MonitorPlay },
  { href: "/admin/blog", label: "Blog", icon: Newspaper },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/sales", label: "Sales", icon: ReceiptIndianRupee },
  { href: "/admin/learners", label: "Learners", icon: Users },
];

export function AdminNav({ variant }: { variant: "sidebar" | "tabs" }) {
  const path = usePathname();
  const activeRef = useRef<HTMLAnchorElement>(null);

  // Keep the current tab in view in the scrolling strip.
  useEffect(() => {
    if (variant === "tabs") activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path, variant]);

  const isActive = (href: string, exact?: boolean) => (exact ? path === href : path === href || path.startsWith(href + "/"));

  if (variant === "tabs") {
    return (
      <nav aria-label="Admin" className="scrollbar-none overflow-x-auto">
        <ul className="flex min-w-max gap-1 px-2">
          {items.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <li key={href}>
                <Link
                  ref={active ? activeRef : undefined}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "-mb-px flex h-11 items-center gap-2 border-b-2 px-3 text-[14px]",
                    active ? "border-accent font-medium text-ink" : "border-transparent text-muted",
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Admin" className="flex flex-col gap-0.5 text-[14px]">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(href, exact);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex h-9 items-center gap-2.5 rounded-[6px] px-2",
              active ? "bg-[#e9e6df] font-medium text-ink" : "text-muted hover:bg-[#eeebe5] hover:text-ink",
            )}
          >
            <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
