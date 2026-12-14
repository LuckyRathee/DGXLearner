import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { IdentityBlock } from "@/components/identity-block";
import { LinkButton } from "@/components/ui";
import { getPublishedCourses } from "@/lib/public-courses";
import { ORG_ID, WEBSITE_ID, absoluteUrl, organizationJsonLd, pageMetadata } from "@/lib/seo";

const description =
  "DGXAI runs DGXLearner, an online platform for practical AI and engineering courses for learners in India. Who we are, what we offer and how our courses teach.";

export const metadata: Metadata = pageMetadata({ title: "About DGXAI and DGXLearner", description, path: "/about" });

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
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              "@id": `${absoluteUrl("/about")}#page`,
              url: absoluteUrl("/about"),
              name: "About DGXAI and DGXLearner",
              description,
              inLanguage: "en-IN",
              isPartOf: { "@id": WEBSITE_ID },
              about: { "@id": ORG_ID },
              mainEntity: { "@id": ORG_ID },
            },
            {
              ...organizationJsonLd(),
              description: "DGXAI runs DGXLearner, an online platform for practical AI and engineering courses.",
            },
          ],
        }}
      />

      <div className="flex max-w-[72ch] flex-col gap-3">
        <h1 className="text-display font-semibold tracking-[-0.01em]">About DGXAI and DGXLearner</h1>
        <p className="text-[16px] leading-7 text-ink-2 sm:text-[17px]">
          DGXLearner is the online course platform of DGXAI. It offers practical courses in AI and engineering for
          learners in India: video lessons in a clear order, progress that is saved as you go, practice quizzes and
          graded tests where a course has them, and prices in Indian rupees with lifetime access.
        </p>
      </div>

      <section aria-labelledby="who" className="flex flex-col gap-3">
        <h2 id="who" className={h2}>Who is DGXAI?</h2>
        {/* TODO(owner): add who is behind DGXAI: founder or team names, relevant experience and
            credentials, where you are based, and when DGXAI started. Keep it factual; mirror any
            public profiles in organizationJsonLd().sameAs (src/lib/seo.ts). */}
        <p className={body}>
          DGXAI is the team that runs DGXLearner and publishes its courses. Our courses are about practical AI and
          engineering skills, taught through projects you build yourself.
        </p>
      </section>

      <section aria-labelledby="offer" className="flex flex-col gap-3">
        <h2 id="offer" className={h2}>What does DGXLearner offer?</h2>
        <p className={body}>
          DGXLearner offers self-paced online courses that you buy once and keep. Each course is split into modules of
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
        <h2 id="approach" className={h2}>How are DGXLearner courses taught?</h2>
        <p className={body}>
          Our courses are built around doing: a fixed order to follow, something to build, and questions to check
          yourself with before moving on. Where good free videos already exist, a course can use them, embedded from
          YouTube with credit to their creators, and DGXAI adds the structure, projects and checks around them.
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
        <h2 id="contact" className={h2}>How do I contact DGXAI?</h2>
        <p className={body}>
          Use the <Link href="/contact" className={link}>contact page</Link> for questions about a course, a payment,
          a coupon or your account.
        </p>
        <IdentityBlock />
      </section>
    </main>
  );
}
