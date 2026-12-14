export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-[720px] flex-col gap-6 px-5 pt-8 pb-16 sm:pt-12 sm:pb-24 sm:px-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="label-mono text-muted">Last updated {updated}</p>
      </div>
      <div className="flex flex-col gap-4 text-ink-2 [&_h2]:mt-4 [&_h2]:text-heading [&_h2]:font-semibold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
