import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ─── Buttons ──────────────────────────────────────────────────────────── */

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[6px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-ink-2",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-sunken",
  ghost: "text-ink hover:bg-sunken",
  danger: "border border-[#e7b8be] bg-surface text-danger hover:bg-danger-soft",
};
const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-[15px]",
  sm: "h-10 px-3.5 text-[14px] sm:h-9",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cx(base, variants[variant], sizes[size], extra);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/* ─── Form fields ──────────────────────────────────────────────────────── */

export const inputClass =
  // 16px on phones so iOS doesn't zoom the page when a field gets focus.
  "w-full rounded-[6px] border border-line-strong bg-surface px-3 py-2.5 text-[16px] leading-5 text-ink placeholder:text-faint focus-visible:outline-2 focus-visible:outline-accent sm:text-[14px]";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-small font-medium">
        {label}
        {hint ? <span className="font-normal text-muted"> · {hint}</span> : null}
      </label>
      {children}
      {error ? <p className="text-small text-danger">{error}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(inputClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(inputClass, "resize-y", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(inputClass, "pr-8", className)} {...props} />;
}

export function FormMessage({ state }: { state: { error?: string; message?: string } | null | undefined }) {
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" className="text-small text-danger">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="text-small text-success">
        {state.message}
      </p>
    );
  return null;
}

/* ─── Display ──────────────────────────────────────────────────────────── */

export function Progress({ value, tone = "accent", height = 4 }: { value: number; tone?: "accent" | "success" | "muted"; height?: 2 | 4 }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const fill = tone === "success" ? "bg-success" : tone === "muted" ? "bg-faint" : "bg-accent";
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cx("w-full overflow-hidden rounded-full bg-track", height === 2 ? "h-0.5" : "h-1")}
    >
      <div className={cx("h-full transition-[width] duration-200 ease-out", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatusLabel({ status }: { status: "draft" | "published" | "archived" | "paid" | "created" | "failed" | "refunded" | "active" | "paused" | "expired" }) {
  const map: Record<string, { text: string; cls: string; dot: string }> = {
    published: { text: "Published", cls: "text-success", dot: "bg-success" },
    paid: { text: "Paid", cls: "text-success", dot: "bg-success" },
    active: { text: "Active", cls: "text-success", dot: "bg-success" },
    draft: { text: "Draft", cls: "text-muted", dot: "border-[1.5px] border-faint" },
    created: { text: "Pending", cls: "text-muted", dot: "border-[1.5px] border-faint" },
    paused: { text: "Paused", cls: "text-muted", dot: "border-[1.5px] border-faint" },
    archived: { text: "Archived", cls: "text-muted", dot: "rounded-[1px] bg-faint" },
    expired: { text: "Expired", cls: "text-muted", dot: "rounded-[1px] bg-faint" },
    failed: { text: "Failed", cls: "text-danger", dot: "bg-danger" },
    refunded: { text: "Refunded", cls: "text-danger", dot: "rounded-[1px] bg-danger" },
  };
  const m = map[status];
  return (
    <span className={cx("label-mono inline-flex items-center gap-1.5 text-[11px]", m.cls)}>
      <span className={cx("inline-block size-1.5 rounded-full", m.dot)} aria-hidden="true" />
      {m.text}
    </span>
  );
}

/** Typographic course cover — no image uploads needed. */
export function Cover({
  index,
  title,
  size = "md",
  className,
}: {
  index?: number;
  title: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const titleCls = size === "lg" ? "text-[22px] leading-7" : size === "sm" ? "text-[13px] leading-4" : "text-[17px] leading-[22px]";
  const pad = size === "sm" ? "p-2.5" : size === "lg" ? "p-5" : "p-4";
  return (
    <div className={cx("flex aspect-video flex-col justify-between rounded-[6px] bg-theater", pad, className)}>
      <span className={cx("label-mono text-faint", size === "sm" && "text-[10px]")}>
        DGXAI{index != null ? ` · Course ${String(index).padStart(2, "0")}` : ""}
      </span>
      <div className="flex flex-col gap-2.5">
        {size !== "sm" ? <span className="font-semibold tracking-[-0.01em] text-white"><span className={titleCls}>{title}</span></span> : null}
        <span className="h-0.5 w-6 bg-accent" aria-hidden="true" />
      </div>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[8px] border border-dashed border-line-strong bg-surface/60 px-6 py-10">
      <p className="text-heading font-medium">{title}</p>
      {body ? <p className="max-w-[60ch] text-small text-muted">{body}</p> : null}
      {action}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.01em] sm:text-[28px] sm:leading-9">{title}</h1>
        {description ? <p className="text-small text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-[8px] border border-line bg-surface", className)} {...props} />;
}

/** The DGXAI mark: a D and an X cut from one shape, with the signal-orange corner. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 303 171" aria-hidden="true" className={cx("h-[15px] w-auto shrink-0", className)}>
      <path fill="currentColor" fillRule="evenodd" d="M0 0H130L186 55L242 0H303L217 85.5L303 171H242L186 116L130 171H0Z M42 43H114L156 85.5L114 128H42Z" />
      <path fill="#d9480f" d="M244 85.5H303V143Z" />
    </svg>
  );
}

export function Wordmark({ suffix = "Learner" }: { suffix?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex items-baseline gap-2">
        <span className="text-[17px] font-semibold tracking-[-0.01em]">DGXAI</span>
        <span className="label-mono text-muted">{suffix}</span>
      </span>
    </span>
  );
}
