"use client";

import { useRef, useState } from "react";
import { Bold, Code, Heading2, Heading3, Image as ImageIcon, Italic, Link2, List, ListOrdered, Quote, Table2, type LucideIcon } from "lucide-react";
import { PostBody } from "@/components/post-body";
import { cx, inputClass } from "@/components/ui";
import { readingMinutes, wordCount } from "@/lib/post-text";

type Tool = { label: string; icon: LucideIcon } & (
  | { wrap: [string, string]; sample: string }
  | { line: string | ((i: number) => string) }
  | { block: string }
);

const tools: Tool[] = [
  { label: "Heading", icon: Heading2, line: "## " },
  { label: "Small heading", icon: Heading3, line: "### " },
  { label: "Bold", icon: Bold, wrap: ["**", "**"], sample: "bold text" },
  { label: "Italic", icon: Italic, wrap: ["*", "*"], sample: "italic text" },
  { label: "Link", icon: Link2, wrap: ["[", "](https://)"], sample: "link text" },
  { label: "Bulleted list", icon: List, line: "- " },
  { label: "Numbered list", icon: ListOrdered, line: (i) => `${i + 1}. ` },
  { label: "Quote", icon: Quote, line: "> " },
  { label: "Code block", icon: Code, wrap: ["```\n", "\n```"], sample: "code" },
  { label: "Image", icon: ImageIcon, wrap: ["![", "](https://)"], sample: "describe the image" },
  { label: "Table", icon: Table2, block: "| Column A | Column B |\n| --- | --- |\n| First | Second |" },
];

/** Markdown text box with formatting buttons and a preview that renders exactly like the public post. */
export function BodyEditor({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const [view, setView] = useState<"write" | "preview">("write");
  const ref = useRef<HTMLTextAreaElement>(null);

  function apply(tool: Tool) {
    const el = ref.current;
    if (!el) return;
    el.focus();
    let { selectionStart: from, selectionEnd: to } = el;
    const before = value.slice(0, from);
    let insert: string;
    let select: [number, number];
    if ("wrap" in tool) {
      const inner = value.slice(from, to) || tool.sample;
      const lead = tool.wrap[0].includes("\n") && before && !before.endsWith("\n") ? "\n" : "";
      insert = lead + tool.wrap[0] + inner + tool.wrap[1];
      const start = from + lead.length + tool.wrap[0].length;
      select = [start, start + inner.length];
    } else if ("line" in tool) {
      const { line } = tool;
      from = before.lastIndexOf("\n") + 1;
      const end = value.indexOf("\n", to);
      to = end < 0 ? value.length : end;
      insert = value
        .slice(from, to)
        .split("\n")
        .map((l, i) => (typeof line === "string" ? line : line(i)) + l)
        .join("\n");
      select = [from + insert.length, from + insert.length];
    } else {
      const gap = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
      from = to;
      insert = `${gap}${tool.block}\n`;
      select = [from + insert.length, from + insert.length];
    }
    el.setSelectionRange(from, to);
    // insertText keeps the browser's undo history; setRangeText is the fallback.
    if (!document.execCommand("insertText", false, insert)) {
      el.setRangeText(insert, from, to);
      onChange(el.value);
    }
    el.setSelectionRange(...select);
  }

  const words = wordCount(value);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="body" className="text-small font-medium">Post</label>
        <div className="flex gap-1" role="group" aria-label="Editor view">
          {(["write", "preview"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cx("h-9 rounded-[6px] px-3 text-[14px]", view === v ? "bg-[#e9e6df] font-medium" : "text-muted hover:bg-sunken hover:text-ink")}
            >
              {v === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
      </div>
      {/* The text box stays mounted under the preview, so it is still submitted with the form. */}
      <div className={cx("flex-col gap-1.5", view === "preview" ? "hidden" : "flex")}>
        <div role="toolbar" aria-label="Formatting" className="scrollbar-none flex gap-0.5 overflow-x-auto rounded-[6px] border border-line bg-sunken/60 p-1">
          {tools.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.label}
              aria-label={t.label}
              onClick={() => apply(t)}
              className="flex size-9 shrink-0 items-center justify-center rounded-[5px] text-ink-2 hover:bg-surface hover:text-ink"
            >
              <t.icon className="size-[18px]" strokeWidth={1.6} aria-hidden="true" />
            </button>
          ))}
        </div>
        <textarea
          id="body"
          name="body"
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          rows={22}
          className={cx(inputClass, "min-h-[320px] resize-y font-mono leading-6 sm:text-[14px] sm:leading-6")}
        />
      </div>
      {view === "preview" ? (
        <div className="min-h-[320px] rounded-[6px] border border-line-strong bg-surface p-4 sm:p-6">
          {value.trim() ? <div className="max-w-[68ch]"><PostBody markdown={value} /></div> : <p className="text-muted">Nothing to preview yet.</p>}
        </div>
      ) : null}
      <p className="num text-small text-muted">
        {words.toLocaleString("en-IN")} {words === 1 ? "word" : "words"}{words ? ` · ${readingMinutes(value)} min read` : ""}
      </p>
    </div>
  );
}
