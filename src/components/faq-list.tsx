import type { ReactNode } from "react";
import { cx } from "@/components/ui";

export interface FaqItem {
  /** Anchor id, so answers can be linked to. */
  id?: string;
  q: string;
  /** The direct answer, shown first and used verbatim in FAQPage JSON-LD. */
  a: string;
  /** Details after the answer: lists, tables, links. */
  more?: ReactNode;
}

/** Question headings, each followed by its direct answer, then details. Everything is in the server HTML. */
export function FaqList({ items, level = 3, className }: { items: FaqItem[]; level?: 2 | 3; className?: string }) {
  const H = level === 2 ? "h2" : "h3";
  return (
    <div className={cx("flex flex-col gap-7", className)}>
      {items.map((item) => (
        <div key={item.q} id={item.id} className="flex scroll-mt-24 flex-col gap-2">
          <H className={level === 2 ? "text-title font-semibold" : "text-heading font-semibold"}>{item.q}</H>
          <p className="max-w-[68ch] text-ink-2">{item.a}</p>
          {item.more ? <div className="flex max-w-[68ch] flex-col gap-2 text-ink-2 [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">{item.more}</div> : null}
        </div>
      ))}
    </div>
  );
}
