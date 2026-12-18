import { getPublishedPosts } from "@/lib/posts";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** RSS feed of the blog, for feed readers and search engines. */
export async function GET() {
  const posts = await getPublishedPosts(30);
  const items = posts.map((p) => {
    const url = esc(absoluteUrl(`/blog/${p.slug}`));
    return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.published_at!).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>DGX Learner blog</title>
<link>${esc(absoluteUrl("/blog"))}</link>
<atom:link href="${esc(absoluteUrl("/blog/feed.xml"))}" rel="self" type="application/rss+xml"/>
<description>Guides to tech skills from DGXai</description>
<language>en-in</language>
${items.join("\n")}
</channel></rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
