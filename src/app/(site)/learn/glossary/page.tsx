import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { glossary } from "@/lib/glossary";
import { ORG_ID, absoluteUrl, breadcrumbJsonLd, pageGraph, pageMetadata, webPageJsonLd } from "@/lib/seo";

const title = "AI engineering glossary";
const description =
  "Plain-English definitions of AI engineering terms, from neural networks and Transformers to RAG, AI agents and MCP, with the course week that covers each.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/learn/glossary" });

const link = "underline underline-offset-2 hover:text-accent-text";

export default function GlossaryPage() {
  const url = absoluteUrl("/learn/glossary");
  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      <JsonLd
        data={pageGraph(
          webPageJsonLd({ path: "/learn/glossary", name: title, description, mainEntity: { "@id": `${url}#terms` } }),
          breadcrumbJsonLd("/learn/glossary", [{ name: "Home", path: "/" }, { name: "AI glossary", path: "/learn/glossary" }]),
          {
            "@type": "DefinedTermSet",
            "@id": `${url}#terms`,
            name: "AI engineering glossary",
            description,
            url,
            inLanguage: "en-IN",
            publisher: { "@id": ORG_ID },
            hasDefinedTerm: glossary.map((t) => ({
              "@type": "DefinedTerm",
              "@id": `${url}#${t.id}`,
              name: t.term,
              description: t.definition,
              url: `${url}#${t.id}`,
              inDefinedTermSet: { "@id": `${url}#terms` },
            })),
          },
        )}
      />

      <div className="flex max-w-[72ch] flex-col gap-3">
        <h1 className="text-display font-semibold tracking-[-0.01em]">AI engineering glossary</h1>
        <p className="text-[16px] leading-7 text-ink-2 sm:text-[17px]">
          Short definitions of the terms you meet when learning AI engineering, in the order our AI engineering course
          covers them: from neural networks and Transformers, through large language models and RAG, to agents and
          MCP. Each term links to the DGX Learner course week that covers it.
        </p>
      </div>

      <nav aria-label="Terms" className="max-w-[1000px]">
        <ul className="flex flex-wrap gap-2">
          {glossary.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                className="inline-flex min-h-9 items-center rounded-[6px] border border-line bg-surface px-3 text-[14px] hover:border-line-strong hover:text-accent-text"
              >
                {t.term}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col">
        {glossary.map((t) => (
          <section key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="flex scroll-mt-24 flex-col gap-2 border-t border-line py-6">
            <h2 id={`${t.id}-title`} className="text-title font-semibold break-words">{t.term}</h2>
            <p className="max-w-[68ch] text-ink-2">{t.definition}</p>
            <p className="text-small text-muted">
              Covered in Week {t.course.week} of{" "}
              <Link href={`/courses/${t.course.slug}`} className={link}>{t.course.title}</Link>
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
