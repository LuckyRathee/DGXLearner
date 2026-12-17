export function LegalPage({ title, from, children }: { title: string; /** Date a policy takes effect. */ from?: string; children: React.ReactNode }) {
  return (
    <main className="site-container flex flex-col gap-6 pt-8 pb-16 sm:pt-12 sm:pb-24 [&>*]:max-w-[72ch]">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{title}</h1>
        {from ? <p className="label-mono text-muted">Effective from {from}</p> : null}
      </div>
      <div className="flex flex-col gap-4 text-ink-2 [&_h2]:mt-4 [&_h2]:text-heading [&_h2]:font-semibold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
