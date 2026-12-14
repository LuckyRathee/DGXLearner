"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/login/actions";

export function initials(name: string | null, email: string) {
  const source = name?.trim() || email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function AccountMenu({ name, email }: { name: string | null; email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex size-9 items-center justify-center rounded-full border border-line bg-surface text-[13px] font-medium"
      >
        {initials(name, email)}
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-60 rounded-[8px] border border-line bg-surface p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
          <div className="px-2.5 py-2">
            <p className="truncate text-small font-medium">{name || "Your account"}</p>
            <p className="truncate text-small text-muted">{email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link href="/account" onClick={() => setOpen(false)} className="block rounded-[6px] px-2.5 py-2 text-[14px] hover:bg-sunken">
            Account and purchases
          </Link>
          <form action={signOut}>
            <button type="submit" className="block w-full rounded-[6px] px-2.5 py-2 text-left text-[14px] hover:bg-sunken">
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
