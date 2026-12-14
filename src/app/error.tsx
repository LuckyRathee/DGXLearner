"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-[560px] flex-col justify-center gap-5 px-6">
      <span className="label-mono text-danger">Something went wrong</span>
      <h1 className="text-title font-semibold">We couldn&apos;t load this page</h1>
      <p className="text-muted">Try again. If it keeps happening, contact us and tell us what you were doing.</p>
      <div><Button onClick={reset}>Try again</Button></div>
    </main>
  );
}
