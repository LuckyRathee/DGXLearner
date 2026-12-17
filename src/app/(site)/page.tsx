import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CourseCard } from "@/components/course-card";
import { FaqList } from "@/components/faq-list";
import { JsonLd } from "@/components/json-ld";
import { SubjectNav, courseSubjects } from "@/components/subject-nav";
import { PostGrid } from "@/components/post-card";
import { LinkButton, buttonClass } from "@/components/ui";
import { getProfile } from "@/lib/auth";
import { courseFacts, plural } from "@/lib/course-facts";
import { videoSeconds } from "@/lib/curriculum";
import { env } from "@/lib/env";
import { sharedFaq } from "@/lib/faq-answers";
import { glossary } from "@/lib/glossary";
import { getPublishedPosts } from "@/lib/posts";
import { getPublishedCourses } from "@/lib/public-courses";
import { ORG_ID, WEBSITE_ID, absoluteUrl, pageMetadata } from "@/lib/seo";
import { formatTotalDuration } from "@/lib/youtube";

const title = "DGX Learner: Practical Tech Courses for Learners in India";
const description =
  "Learn tech skills by building. Self-paced courses from DGXAI with real projects, a clear order and one-time prices in rupees, starting with AI engineering.";

export const metadata: Metadata = { ...pageMetadata({ title, description, path: "/" }), title: { absolute: title } };

/** Glossary entries explained on the home page, in the order the AI courses teach them. */
const TOPICS = ["neural-network", "large-language-model", "rag", "agentic-rag", "ai-agent", "mcp"];

const link = "underline underline-offset-2 hover:text-accent-text";
const more = "text-small font-medium text-muted underline-offset-2 hover:text-ink hover:underline";

function SectionHead({ id, title, body, action }: { id: string; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-[24px] leading-8 font-semibold tracking-[-0.01em] sm:text-[28px] sm:leading-9">{title}</h2>
        {body ? <p className="max-w-[64ch] text-muted">{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** The public front page. Signed-in learners go straight to their own Home. */
export default async function FrontPage() {
  if (await getProfile()) redirect("/home");
  const [courses, posts] = await Promise.all([getPublishedCourses(), getPublishedPosts(3)]);
  const paymentsOpen = env.razorpayConfigured();

  const rows = courses.map(({ course, curriculum }) => ({
    course,
    facts: courseFacts(course, curriculum),
    card: { ...course, lessonCount: curriculum.ordered.length, totalSeconds: videoSeconds(curriculum.ordered) ?? 0 },
  }));
  // The hero shows the outline of the course with the most modules.
  const outline = [...rows].sort((a, b) => b.facts.modules - a.facts.modules)[0];
  const timed = rows.some((r) => r.facts.totalSeconds);
  const subjects = courseSubjects(courses.map((c) => c.course));
  const previews = rows.reduce((n, r) => n + r.facts.previews, 0);
  const graded = rows.some((r) => r.facts.quizzes + r.facts.tests > 0);
  const topics = TOPICS.map((id) => glossary.find((t) => t.id === id)).filter((t) => t !== undefined);

  const steps = [
    {
      title: "Pick a course",
      body: previews
        ? `See the full outline before you pay. ${plural(previews, "lesson is", "lessons are")} free to watch with an account.`
        : "See the full outline and price before you pay.",
    },
    {
      title: "Follow the order",
      body: "Each lesson builds on the last. Your progress is saved, so you can stop and carry on from any device.",
    },
    {
      title: "Build as you go",
      body: "Courses are built around projects you make yourself, so you finish with work you can show.",
    },
    ...(graded
      ? [{ title: "Check yourself", body: "Practice quizzes explain the answers. Graded tests open once you have watched the videos before them." }]
      : []),
  ];

  return (
    <main className="flex flex-col">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "@id": `${absoluteUrl("/")}#page`,
              url: absoluteUrl("/"),
              name: title,
              description,
              inLanguage: "en-IN",
              isPartOf: { "@id": WEBSITE_ID },
              about: { "@id": ORG_ID },
            },
            ...(courses.length
              ? [
                  {
                    "@type": "ItemList",
                    name: "DGXLearner courses",
                    itemListElement: courses.map(({ course }, i) => ({
                      "@type": "ListItem",
                      position: i + 1,
                      url: absoluteUrl(`/courses/${course.slug}`),
                      name: course.title,
                    })),
                  },
                ]
              : []),
          ],
        }}
      />

      <section aria-labelledby="hero" className="border-b border-line">
        <div className="site-container grid items-center gap-x-16 gap-y-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:py-20">
          <div className="flex flex-col items-start gap-5">
            <h1 id="hero" className="max-w-[16ch] text-[38px] leading-[1.08] font-semibold tracking-[-0.025em] sm:text-[52px] xl:text-[60px]">
              Learn tech skills by building
            </h1>
            <p className="max-w-[54ch] text-[17px] leading-7 text-ink-2">
              Practical, self-paced courses from DGXAI for people in India who want to work in tech. Follow a clear order,
              build real projects and check what you know. We&apos;re starting with AI engineering.
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/courses">Browse courses</LinkButton>
              <LinkButton href="/signup" variant="secondary">Create a free account</LinkButton>
            </div>
          </div>
          {outline ? (
            <Link href={`/courses/${outline.course.slug}`} className="group flex flex-col gap-5 rounded-[10px] bg-theater p-5 text-white sm:p-7">
              <span className="text-[19px] leading-6 font-semibold">{outline.course.title}</span>
              <ol className="flex flex-col">
                {outline.facts.learn.slice(0, 7).map((m) => (
                  <li key={m.title} className="border-t border-white/12 py-2.5 text-[15px] text-[#d3cfc6]">{m.title}</li>
                ))}
              </ol>
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-medium underline-offset-4 group-hover:underline">See the full outline</span>
                <span className="num font-mono text-[15px]">{outline.facts.price}</span>
              </span>
            </Link>
          ) : null}
        </div>
      </section>

      <div className="site-container flex flex-col gap-16 py-14 sm:gap-24 sm:py-20">
        {rows.length ? (
          <section aria-labelledby="courses" className="flex flex-col gap-7">
            <SectionHead id="courses" title="Courses" body="Buy one course at a time. It stays in your account for good." action={<Link href="/courses" className={more}>All courses</Link>} />
            <SubjectNav subjects={subjects} />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-x-6 gap-y-10">
              {rows.slice(0, 8).map((r, i) => <CourseCard key={r.course.id} course={r.card} index={i + 1} />)}
            </div>
          </section>
        ) : null}

        {rows.length > 1 ? (
          <section aria-labelledby="compare" className="flex flex-col gap-7">
            <SectionHead id="compare" title="Which course should you take?" body="What each one includes, side by side." />
            <table className="rtable w-full border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-[14px]">
              <thead>
                <tr className="text-left text-small text-muted [&_th]:border-b [&_th]:border-line [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
                  <th scope="col" className="w-[44%]">Course</th>
                  {timed ? <th scope="col">Length</th> : null}
                  <th scope="col">Videos</th>
                  <th scope="col">Practice quizzes</th>
                  <th scope="col">Graded tests</th>
                  <th scope="col">Free previews</th>
                  <th scope="col">Price</th>
                </tr>
              </thead>
              <tbody className="num [&_td]:border-b [&_td]:border-line [&_td]:px-4 [&_td]:py-3.5 [&_tr:last-child>*]:border-b-0">
                {rows.map(({ course, facts }) => (
                  <tr key={course.id} className="align-top">
                    <th scope="row" className="rt-main border-b border-line px-4 py-3.5 text-left font-normal">
                      <Link href={`/courses/${course.slug}`} className="font-medium hover:text-accent-text">{course.title}</Link>
                      {course.summary ? <span className="mt-0.5 block max-w-[60ch] text-small text-muted">{course.summary}</span> : null}
                    </th>
                    {timed ? <td data-label="Length">{facts.totalSeconds ? formatTotalDuration(facts.totalSeconds) : "Not listed"}</td> : null}
                    <td data-label="Videos">{facts.videos}</td>
                    <td data-label="Practice quizzes">{facts.quizzes || "None"}</td>
                    <td data-label="Graded tests">{facts.tests || "None"}</td>
                    <td data-label="Free previews">{facts.previews || "None"}</td>
                    <td data-label="Price" className="font-mono">{facts.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        <section aria-labelledby="topics" className="flex flex-col gap-7">
          <SectionHead id="topics" title="AI terms in plain English" body="The ideas behind modern AI apps, in the order our AI courses teach them." action={<Link href="/learn/glossary" className={more}>Full glossary</Link>} />
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {topics.map((t) => (
              <div key={t.id} className="flex flex-col gap-1.5 border-t border-line-strong pt-4">
                <dt className="text-heading font-semibold">
                  <Link href={`/learn/glossary#${t.id}`} className="hover:text-accent-text">{t.term}</Link>
                </dt>
                <dd className="text-ink-2">{t.definition}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="how" className="flex flex-col gap-7">
          <SectionHead id="how" title="How a course works" />
          <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="num flex size-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-[14px] font-medium" aria-hidden="true">{i + 1}</span>
                <div className="flex flex-col gap-1 pt-1">
                  <h3 className="text-heading leading-6 font-semibold">{s.title}</h3>
                  <p className="text-ink-2">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {posts.length ? (
          <section aria-labelledby="blog" className="flex flex-col gap-7">
            <SectionHead id="blog" title="From the blog" action={<Link href="/blog" className={more}>All posts</Link>} />
            <PostGrid posts={posts} />
          </section>
        ) : null}

        <section aria-labelledby="questions" className="grid gap-x-16 gap-y-7 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <div className="flex flex-col gap-2">
            <h2 id="questions" className="text-[24px] leading-8 font-semibold tracking-[-0.01em] sm:text-[28px] sm:leading-9">Common questions</h2>
            <p className="text-muted">
              More answers are in the <Link href="/faq" className={link}>full FAQ</Link>, or <Link href="/contact" className={link}>contact us</Link>.
            </p>
          </div>
          {/* FAQPage structured data lives on /faq only, so the same answers aren't marked up twice. */}
          <FaqList
            items={[
              sharedFaq.what,
              ...(paymentsOpen
                ? [sharedFaq.oneTime]
                : [{ ...sharedFaq.oneTime, a: `${sharedFaq.oneTime.a} Online payment isn't open yet, so use the contact page to ask about access.` }]),
              sharedFaq.access,
              sharedFaq.devices,
            ]}
          />
        </section>
      </div>

      <section aria-labelledby="start" className="bg-theater text-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-12 sm:py-16">
          <div className="flex flex-col gap-1.5">
            <h2 id="start" className="text-[24px] leading-8 font-semibold tracking-[-0.01em] sm:text-[28px] sm:leading-9">
              {previews ? "Try a lesson before you buy" : "Ready to start?"}
            </h2>
            <p className="max-w-[56ch] text-[#d3cfc6]">
              {previews ? "Create a free account and watch the preview lessons first." : "Create a free account and pick your first course."}
            </p>
          </div>
          <Link href="/signup" className={buttonClass("secondary", "md", "border-white")}>Create a free account</Link>
        </div>
      </section>
    </main>
  );
}
