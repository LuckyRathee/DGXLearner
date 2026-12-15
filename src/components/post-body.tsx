import { Children, isValidElement, type ReactNode } from "react";
import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/post-text";

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : ""))
    .join("");
}

const link = "underline underline-offset-2 hover:text-accent-text";

/* The post title is the page's only h1, so a "#" heading in the text is shown as an h2. */
const components: Components = {
  h1: ({ children }) => <h2 id={headingId(textOf(children))} className="mt-6 scroll-mt-24 text-title font-semibold">{children}</h2>,
  h2: ({ children }) => <h2 id={headingId(textOf(children))} className="mt-6 scroll-mt-24 text-title font-semibold">{children}</h2>,
  h3: ({ children }) => <h3 id={headingId(textOf(children))} className="mt-3 scroll-mt-24 text-heading font-semibold">{children}</h3>,
  h4: ({ children }) => <h4 className="mt-2 font-semibold">{children}</h4>,
  a: ({ href = "", children }) =>
    href.startsWith("/") && !href.startsWith("//") ? (
      <Link href={href} className={link}>{children}</Link>
    ) : href.startsWith("#") ? (
      <a href={href} className={link}>{children}</a>
    ) : (
      <a href={href} className={link} target="_blank" rel="noopener noreferrer">{children}</a>
    ),
  ul: ({ children }) => <ul className="flex list-disc flex-col gap-1.5 pl-5">{children}</ul>,
  ol: ({ children, start }) => <ol start={start} className="flex list-decimal flex-col gap-1.5 pl-5">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="flex flex-col gap-3 border-l-2 border-line-strong pl-4 text-muted">{children}</blockquote>,
  code: ({ children }) => <code className="rounded-[4px] bg-sunken px-1 py-0.5 font-mono text-[0.88em] [overflow-wrap:anywhere]">{children}</code>,
  pre: ({ children }) => (
    <pre tabIndex={0} className="overflow-x-auto rounded-[8px] bg-theater p-4 text-[13px] leading-5 text-white [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[13px] [&_code]:[overflow-wrap:normal]">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-[8px] border border-line bg-surface" tabIndex={0}>
      <table className="w-full min-w-[480px] border-collapse text-[14px] leading-5">{children}</table>
    </div>
  ),
  th: ({ children, style }) => <th scope="col" style={style} className="border-b border-line bg-sunken/60 px-3.5 py-2.5 text-left font-medium">{children}</th>,
  td: ({ children, style }) => <td style={style} className="border-t border-line px-3.5 py-2.5 align-top">{children}</td>,
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ src, alt }) => <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" className="h-auto max-w-full rounded-[8px]" />,
  hr: () => <hr className="my-3 border-line" />,
};

/**
 * A post's Markdown as React elements. Raw HTML is skipped and unsafe link schemes are dropped by react-markdown,
 * so post text can't run scripts. Works on the server (post pages) and in the admin editor's preview.
 */
export function PostBody({ markdown }: { markdown: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 text-[16px] leading-7 break-words text-ink-2 [&_h2]:text-ink [&_h3]:text-ink [&_strong]:font-semibold [&_strong]:text-ink">
      <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {markdown}
      </Markdown>
    </div>
  );
}
