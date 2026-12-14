"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, MonitorPlay, ReceiptIndianRupee, TicketPercent, Users } from "lucide-react";
import { cx } from "@/components/ui";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/courses", label: "Courses", icon: MonitorPlay },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/sales", label: "Sales", icon: ReceiptIndianRupee },
  { href: "/admin/learners", label: "Learners", icon: Users },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-0.5 text-[14px] max-md:flex-row max-md:flex-wrap">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path === href || path.startsWith(href + "/");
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
