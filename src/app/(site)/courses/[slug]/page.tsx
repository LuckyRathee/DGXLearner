import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { getCourseBySlug, getMyProgress, hasAccess, progressFor } from "@/lib/data";
import { Button, Card, Cover, LinkButton, Progress } from "@/components/ui";
import { CurriculumList, countLabel } from "@/components/curriculum-list";
import { formatPrice } from "@/lib/money";
import { env } from "@/lib/env";
import { courseFacts, completionRules, durationLabel, passMarkLabel, plural } from "@/lib/course-facts";
import { extrasFor } from "@/lib/course-extras";
import { getPublishedPosts } from "@/lib/posts";
import { courseAtAGlance, courseDescription, courseFaq, courseJsonLd } from "@/lib/course-seo";
import { termsForCourse } from "@/lib/glossary";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, faqJsonLd, pageGraph, pageMetadata, webPageJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { KeyFacts } from "@/components/key-facts";
import { FaqList } from "@/components/faq-list";
import { enrollFree } from "../actions";

const updatedFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCourseBySlug(slug);
  if (!data) return { title: "Course not found", robots: { index: false, follow: false } };
  const { course, curriculum } = data;
  // Share images come from ./opengraph-image.tsx; leaving openGraph.images unset lets that file apply.
  return pageMetadata({
    title: extrasFor(course.slug)?.seoTitle ?? course.title,
    description: courseDescription(course, courseFacts(course, curriculum)),
    path: `/courses/${course.slug}`,
    // Only published courses are meant for search; archived ones stay visible to their owners.
    noindex: course.status !== "published",
    siteImage: false,
  });
}

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { welcome } = await searchParams;
  const data = await getCourseBySlug(slug);
  if (!data) notFound();
  const { course, lessons, curriculum } = data;

  const profile = await getProfile();
  const owns = await hasAccess(profile?.id, course.id, profile?.role === "admin");
  const progressRows = owns && profile ? await getMyProgress(profile.id, course.id) : [];
  const done = new Set(progressRows.filter((p) => p.completed_at).map((p) => p.lesson_id));
  const viewed = new Set(progressRows.map((p) => p.lesson_id));
  const progress = progressFor(course.id, lessons.length, progressRows);
  const nextLesson = lessons.find((l) => !done.has(l.id)) ?? lessons[0];
  const previews = lessons.filter((l) => l.kind === "video" && l.is_preview);

  const facts = courseFacts(course, curriculum);
  const published = course.status === "published";
  const faq = courseFaq(course, facts, env.razorpayConfigured());
  const terms = termsForCourse(course.slug);
  // Posts that name this course as their related course, link to it in their text, or share its subject.
  const guides = (await getPublishedPosts())
    .filter((p) => p.course_id === course.id || p.body.includes(`/courses/${course.slug}`) || (p.topic && p.topic === course.subject))
    .slice(0, 4);
  const updated = updatedFmt.format(new Date(course.updated_at));
  const path = `/courses/${course.slug}`;
  const glance = courseAtAGlance(course, facts);
  const passMarks = passMarkLabel(facts);
  const duration = durationLabel(facts);
  const factRows: Array<[string, React.ReactNode]> = [
    ...(duration ? [["Length", duration] as [string, React.ReactNode]] : []),
    ...(facts.extras?.pace ? [["Suggested pace", facts.extras.pace] as [string, React.ReactNode]] : []),
    ["Modules", String(facts.modules)],
    ["Videos", String(facts.videos)],
    ["Practice quizzes", facts.quizzes ? String(facts.quizzes) : "None"],
    ["Graded tests", facts.tests ? String(facts.tests) : "None"],
    ...(passMarks ? [["Pass mark", passMarks] as [string, React.ReactNode]] : []),
    ...(facts.previews ? [["Free previews", plural(facts.previews, "video", "videos")] as [string, React.ReactNode]] : []),
    ["Price", course.price === 0 ? "Free" : `${facts.price}, one-time payment`],
    ...(facts.extras?.level ? [["Level", facts.extras.level] as [string, React.ReactNode]] : []),
    ["Language", facts.language],
    ["Access", "Lifetime, with no expiry date"],
    ["Format", "Online and self-paced, in your browser"],
  ];

  return (
    <main className="site-container flex flex-col gap-10 pt-5 pb-16 sm:pt-8 sm:pb-24">
      <JsonLd
        data={pageGraph(
          webPageJsonLd({
            path,
            name: extrasFor(course.slug)?.seoTitle ?? course.title,
            description: courseDescription(course, facts),
            mainEntity: { "@id": `${absoluteUrl(path)}#course` },
            about: { "@id": `${absoluteUrl(path)}#course` },
            dateModified: course.updated_at,
            ...(course.thumbnail_url ? { primaryImageOfPage: course.thumbnail_url } : {}),
          }),
          breadcrumbJsonLd(path, [{ name: "Home", path: "/" }, { name: "Courses", path: "/courses" }, { name: course.title, path }]),
          courseJsonLd(course, facts, { published }),
          faqJsonLd(path, faq, { about: { "@id": `${absoluteUrl(path)}#course` } }),
        )}
      />
      <Link href={owns ? "/home" : "/courses"} className="text-small text-muted hover:text-ink">
        ← {owns ? "Home" : "All courses"}
      </Link>

      {welcome && owns ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#cfe3d7] bg-success-soft px-5 py-4">
          <p className="font-medium text-success">You&apos;re in. This course is now yours, for life.</p>
          {lessons[0] ? <LinkButton href={`/courses/${slug}/${lessons[0].id}`} size="sm">Start the course →</LinkButton> : null}
        </div>
      ) : null}

      {/* Phones and tablets: title, then the buy/progress card, then lessons. Desktop: card in a sticky right column. */}
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_400px] 2xl:gap-x-16">
        <div className="flex min-w-0 flex-col gap-3">
          <span className="label-mono num text-muted">
            {curriculum.modules.length} {curriculum.modules.length === 1 ? "module" : "modules"} · {lessons.length} {lessons.length === 1 ? "item" : "items"}
            {duration ? ` · ${duration}` : ""}
            {course.status === "archived" ? " · Archived" : ""}
          </span>
          <h1 className="text-display font-semibold tracking-[-0.01em] break-words">{course.title}</h1>
          {course.summary ? <p className="max-w-[68ch] text-[16px] leading-7 text-ink-2 sm:text-[17px]">{course.summary}</p> : null}
          <p className="max-w-[68ch] text-ink-2">{glance}</p>
          <p className="label-mono text-muted">
            Last updated <time dateTime={course.updated_at}>{updated}</time>
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-10 lg:col-start-1">
          <section aria-labelledby="key-facts" className="flex max-w-[720px] flex-col gap-3">
            <h2 id="key-facts" className="text-title font-semibold">Key facts</h2>
            <KeyFacts caption={course.title} rows={factRows} />
          </section>

          {course.description ? (
            <section aria-labelledby="about-course" className="flex flex-col gap-3">
              <h2 id="about-course" className="text-title font-semibold">About this course</h2>
              <div className="max-w-[68ch] whitespace-pre-line text-ink-2">{course.description}</div>
            </section>
          ) : null}

          {facts.learn.length ? (
            <section aria-labelledby="learn" className="flex flex-col gap-3">
              <h2 id="learn" className="text-title font-semibold">What you&apos;ll learn</h2>
              <ul className="flex max-w-[68ch] flex-col gap-3">
                {facts.learn.map((l) => (
                  <li key={l.title} className="flex gap-3">
                    <span className="mt-2.5 h-0.5 w-3 shrink-0 bg-accent" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium break-words">{l.title}</span>
                      {l.detail ? <span className="text-ink-2">{l.detail}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* "Who it's for" and prerequisites come from src/lib/course-extras.ts (no database columns yet). */}
          {facts.extras?.audience?.length ? (
            <section aria-labelledby="audience" className="flex flex-col gap-3">
              <h2 id="audience" className="text-title font-semibold">Who this course is for</h2>
              <ul className="flex max-w-[68ch] list-disc flex-col gap-1.5 pl-5 text-ink-2">
                {facts.extras.audience.map((a) => <li key={a}>{a}</li>)}
              </ul>
            </section>
          ) : null}

          {facts.extras?.prerequisites?.length ? (
            <section aria-labelledby="prerequisites" className="flex flex-col gap-3">
              <h2 id="prerequisites" className="text-title font-semibold">Prerequisites</h2>
              <ul className="flex max-w-[68ch] list-disc flex-col gap-1.5 pl-5 text-ink-2">
                {facts.extras.prerequisites.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="lessons" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="lessons" className="text-title font-semibold">Course structure</h2>
              {owns && lessons.length ? (
                <span className="num text-small text-muted">{progress.completed} of {progress.total} complete</span>
              ) : lessons.length ? (
                <span className="num text-small text-muted">{curriculum.modules.length} {curriculum.modules.length === 1 ? "module" : "modules"} · {countLabel(lessons)}</span>
              ) : null}
            </div>
            {lessons.length === 0 ? (
              <p className="text-muted">Lessons coming soon.</p>
            ) : (
              <CurriculumList
                curriculum={curriculum}
                slug={slug}
                owns={owns}
                signedIn={!!profile}
                done={done}
                viewed={viewed}
                canOpen={(l) => owns || (l.kind === "video" && l.is_preview && course.status === "published")}
              />
            )}
          </section>

          <section aria-labelledby="completion" className="flex flex-col gap-3">
            <h2 id="completion" className="text-title font-semibold">How completion works</h2>
            <ul className="flex max-w-[68ch] list-disc flex-col gap-1.5 pl-5 text-ink-2">
              {completionRules(facts).map((r) => <li key={r}>{r}</li>)}
            </ul>
          </section>

          {terms.length ? (
            <section aria-labelledby="terms" className="flex flex-col gap-3">
              <h2 id="terms" className="text-title font-semibold">Key terms in this course</h2>
              <p className="max-w-[68ch] text-ink-2">Short definitions of the ideas this course covers, in the {SITE_NAME} glossary.</p>
              <ul className="flex max-w-[860px] flex-wrap gap-2">
                {terms.map((term) => (
                  <li key={term.id}>
                    <Link
                      href={`/learn/glossary#${term.id}`}
                      className="inline-flex min-h-9 items-center rounded-[6px] border border-line bg-surface px-3 text-[14px] hover:border-line-strong hover:text-accent-text"
                    >
                      {term.term}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {guides.length ? (
            <section aria-labelledby="guides" className="flex flex-col gap-3">
              <h2 id="guides" className="text-title font-semibold">Guides from the blog</h2>
              <ul className="flex max-w-[68ch] flex-col gap-3">
                {guides.map((p) => (
                  <li key={p.id} className="flex flex-col">
                    <Link href={`/blog/${p.slug}`} className="font-medium underline underline-offset-2 hover:text-accent-text">{p.title}</Link>
                    {p.excerpt ? <span className="text-ink-2">{p.excerpt}</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="course-faq" className="flex flex-col gap-5">
            <h2 id="course-faq" className="text-title font-semibold">Questions about this course</h2>
            <FaqList items={faq} />
            <p className="text-small text-muted">
              More answers on the <Link href="/faq" className="underline underline-offset-2 hover:text-ink">{SITE_NAME} FAQ</Link>.
            </p>
          </section>
        </div>

        <aside className="row-start-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Card className="flex flex-col gap-5 p-4 sm:p-5 lg:sticky lg:top-24">
            {/* The cover only earns its space in the desktop side column. */}
            <div className="max-lg:hidden">
              {course.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={course.thumbnail_url} alt="" width={640} height={360} decoding="async" className="aspect-video h-auto w-full rounded-[6px] object-cover" />
              ) : (
                <Cover title={course.title} />
              )}
            </div>
            {owns ? (
              <>
                <div className="flex flex-col gap-2">
                  <Progress value={progress.pct} tone={progress.pct === 100 ? "success" : "accent"} />
                  <span className="num text-small text-muted">{progress.completed} / {progress.total} done · {progress.pct}%{progress.pct === 100 ? " · Course complete" : ""}</span>
                </div>
                {nextLesson ? (
                  <LinkButton href={`/courses/${slug}/${nextLesson.id}`}>
                    {progress.completed === 0 ? "Start course" : progress.pct === 100 ? "Review course" : "Continue"} →
                  </LinkButton>
                ) : null}
              </>
            ) : course.status !== "published" ? (
              <p className="text-small text-muted">This course is no longer available to buy.</p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="num font-mono text-[28px] leading-9 font-medium">{formatPrice(course.price)}</span>
                  <span className="label-mono text-muted">Lifetime access</span>
                </div>
                {course.price === 0 ? (
                  profile ? (
                    <form action={enrollFree.bind(null, course.id, slug)}>
                      <Button type="submit" className="w-full">Enroll for free</Button>
                    </form>
                  ) : (
                    <LinkButton href={`/login?next=/courses/${slug}`}>Sign in to enroll</LinkButton>
                  )
                ) : (
                  <LinkButton href={profile ? `/checkout/${slug}` : `/login?next=/checkout/${slug}`}>Buy course</LinkButton>
                )}
                <ul className="flex flex-col gap-1.5 text-small text-muted">
                  {duration ? <li className="num font-medium text-ink">{duration}</li> : null}
                  <li>{countLabel(lessons)}</li>
                  {previews.length ? <li>{previews.length} free preview {previews.length === 1 ? "video" : "videos"}</li> : null}
                  {lessons.some((l) => l.kind !== "video") ? <li>Quizzes and graded tests to check what you learned</li> : <li>Track your progress lesson by lesson</li>}
                  {course.price > 0 ? <li>Have a coupon? Apply it at checkout.</li> : null}
                </ul>
              </>
            )}
          </Card>
        </aside>
      </div>
    </main>
  );
}
