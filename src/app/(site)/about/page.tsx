import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { IdentityBlock } from "@/components/identity-block";
import { LinkButton } from "@/components/ui";
import { getPublishedCourses } from "@/lib/public-courses";
import { ORG_ID, PARENT_NAME, PARENT_ORG, PARENT_TAGLINE, breadcrumbJsonLd, pageGraph, pageMetadata, webPageJsonLd } from "@/lib/seo";

const title = "About DGX Learner and DGXai";
const description =
  "DGX Learner is the online course platform of DGXai, with practical tech courses for learners in India. Who we are, what we offer and how courses teach.";

export const metadata: Metadata = pageMetadata({ title, description, path: "/about" });

const h2 = "text-title font-semibold";
const body = "max-w-[68ch] text-ink-2";
const link = "underline underline-offset-2 hover:text-accent-text";

export default async function AboutPage() {
  const courses = await getPublishedCourses();
  // The example below describes this course's own week-by-week format (see its description).
  const roadmap = courses.find((c) => c.course.slug === "ai-engineer-roadmap-6-weeks");
  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      <JsonLd
        data={pageGraph(
          webPageJsonLd({
            path: "/about",
            type: "AboutPage",
            name: title,
            description,
            about: { "@id": ORG_ID },
            mainEntity: { "@id": ORG_ID },
            mentions: { "@id": PARENT_ORG["@id"] },
          }),
          breadcrumbJsonLd("/about", [{ name: "Home", path: "/" }, { name: "About", path: "/about" }]),
        )}
      />

      <div className="flex max-w-[72ch] flex-col gap-3">
        <h1 className="text-display font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="text-[16px] leading-7 text-ink-2 sm:text-[17px]">
          DGX Learner is the online course platform of DGXai. It offers practical courses for the tech
          industry, starting with AI engineering, for learners in India: video lessons in a clear order, progress that is saved as you go, practice quizzes and
          graded tests where a course has them, and prices in Indian rupees with lifetime access.
        </p>
      </div>

      <section aria-labelledby="who" className="flex flex-col gap-3">
        <h2 id="who" className={h2}>Who is DGXai?</h2>
        {/* TODO(owner): add who is behind DGXai: founder or team names, relevant experience and
            credentials, where you are based, and when DGXai started. Keep it factual; mirror any
            public profiles in organizationJsonLd().sameAs (src/lib/seo.ts). */}
        <p className={body}>
          {PARENT_NAME} ({PARENT_ORG.legalName}) is the team that runs DGX Learner and publishes its courses. Our
          courses teach practical tech skills through projects you build yourself. Outside DGX Learner, {PARENT_NAME}{" "}
          builds {PARENT_TAGLINE}: see{" "}
          <a href={PARENT_ORG.url} className={link}>dgxai.in</a>.
        </p>
      </section>

      <section aria-labelledby="offer" className="flex flex-col gap-3">
        <h2 id="offer" className={h2}>What does DGX Learner offer?</h2>
        <p className={body}>
          DGX Learner offers self-paced online courses that you buy once and keep. Each course is split into modules of
          videos, with practice quizzes and graded tests where the course includes them, and your progress is saved to
          your account.
        </p>
        <ul className={`${body} flex list-disc flex-col gap-1.5 pl-5`}>
          <li>Free preview videos on courses that have them, once you create a free account.</li>
          <li>Progress tracking: a video counts as watched once you have played almost all of it.</li>
          <li>Practice quizzes you can retry as often as you like, and graded tests with two attempts a day.</li>
          <li>One-time payment in Indian rupees through Razorpay, with coupon codes at checkout.</li>
          <li>Lifetime access, with no expiry date, in your browser on a phone, tablet or computer.</li>
        </ul>
        <p className={body}>
          The details are in the <Link href="/faq" className={link}>frequently asked questions</Link>.
        </p>
      </section>

      <section aria-labelledby="approach" className="flex flex-col gap-3">
        <h2 id="approach" className={h2}>How are DGX Learner courses taught?</h2>
        <p className={body}>
          Our courses are built around doing: a fixed order to follow, something to build, and questions to check
          yourself with before moving on. Where good free videos already exist, a course can use them, embedded from
          YouTube with credit to their creators, and DGXai adds the structure, projects and checks around them.
        </p>
        {roadmap ? (
          <p className={body}>
            For example, in <Link href={`/courses/${roadmap.course.slug}`} className={link}>{roadmap.course.title}</Link>,
            each week has one focus, a set of videos to work through, a project to build and push to GitHub, and
            questions to answer before the next week.
          </p>
        ) : null}
      </section>

      {courses.length ? (
        <section aria-labelledby="courses" className="flex flex-col gap-3">
          <h2 id="courses" className={h2}>Which courses are available?</h2>
          <ul className={`${body} flex list-disc flex-col gap-1.5 pl-5`}>
            {courses.map(({ course }) => (
              <li key={course.id}>
                <Link href={`/courses/${course.slug}`} className={link}>{course.title}</Link>
                {course.summary ? `: ${course.summary}` : ""}
              </li>
            ))}
          </ul>
          <div>
            <LinkButton href="/courses" variant="secondary" size="sm">Browse all courses</LinkButton>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="contact" className="flex max-w-[720px] flex-col gap-3">
        <h2 id="contact" className={h2}>How do I contact DGX Learner?</h2>
        <p className={body}>
          Use the <Link href="/contact" className={link}>contact page</Link> for questions about a course, a payment,
          a coupon or your account.
        </p>
        <IdentityBlock />
      </section>
    </main>
  );
}
