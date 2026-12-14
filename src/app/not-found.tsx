import { LinkButton, Wordmark } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col justify-center gap-6 px-6">
      <Wordmark />
      <div className="flex flex-col gap-2">
        <span className="label-mono text-accent-text">404</span>
        <h1 className="text-display font-semibold tracking-[-0.01em]">This page doesn&apos;t exist</h1>
        <p className="text-muted">The link may be old, or the course may have moved.</p>
      </div>
      <div><LinkButton href="/courses">Browse courses</LinkButton></div>
    </main>
  );
}
