import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { env } from "@/lib/env";
import { courseFacts } from "@/lib/course-facts";
import { glossary } from "@/lib/glossary";
import { getPublishedCourse } from "@/lib/public-courses";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Frequently asked questions",
  description:
    "Answers about DGXLearner by DGXAI: creating an account, buying a course with Razorpay, coupons, refunds, lifetime access, progress, quizzes and graded tests.",
  path: "/faq",
});

/*
 * Every answer here must match how the app works. Sources:
 * - sign-in, sign-up and password reset: src/app/login/actions.ts (email + password, 6-digit email codes)
 * - payments: src/app/(site)/checkout/actions.ts, src/lib/env.ts razorpayConfigured()
 * - coupons: src/lib/coupons.ts, supabase/migrations/0001_init.sql (coupons table)
 * - access and refunds: enrollments + has_access() in 0001_init.sql (no expiry), refundOrder() in src/lib/fulfill.ts
 * - progress, quizzes and tests: tracked-player.tsx (95% watched), submit_quiz() in 0002_modules_quizzes.sql
 */

const link = "underline underline-offset-2 hover:text-accent-text";
const ROADMAP = "ai-engineer-roadmap-6-weeks";

function definition(id: string) {
  return glossary.find((t) => t.id === id)?.definition ?? "";
}

function week(id: string) {
  return glossary.find((t) => t.id === id)?.course.week;
}

export default async function FaqPage() {
  const paymentsOpen = env.razorpayConfigured();
  const roadmap = await getPublishedCourse(ROADMAP);
  const roadmapFacts = roadmap ? courseFacts(roadmap.course, roadmap.curriculum) : null;

  const groups: Array<{ id: string; title: string; items: FaqItem[] }> = [
    {
      id: "about",
      title: "About DGXLearner",
      items: [
        {
          id: "what-is-dgxlearner",
          q: "What is DGXLearner?",
          a: "DGXLearner is the online course platform of DGXAI. It offers practical AI and engineering courses for learners in India. Each course is a set of video lessons in a fixed order, with practice quizzes and graded tests where the course includes them, progress tracking, and a one-time price in Indian rupees.",
          more: (
            <p>
              See <Link href="/courses" className={link}>all DGXLearner courses</Link> or read{" "}
              <Link href="/about" className={link}>about DGXAI</Link>.
            </p>
          ),
        },
        {
          id: "who-runs-it",
          q: "Who runs DGXLearner?",
          a: "DGXLearner is run by DGXAI, the team that publishes its courses. Some courses build on free videos by other creators, embedded from YouTube with credit, and DGXAI adds the order, projects and checks around them. You can reach the team through the contact page.",
          more: (
            <p>
              <Link href="/contact" className={link}>Contact DGXAI</Link>
            </p>
          ),
        },
      ],
    },
    {
      id: "account",
      title: "Account and sign-in",
      items: [
        {
          id: "create-account",
          q: "How do I create a DGXLearner account?",
          a: "Choose Sign in, then Create an account. Sign-up has three short steps: tell us your name and a little about yourself (for example whether you study or work), choose your email address and a password, then type in the 6-digit code we email you. Creating an account is free; you only pay when you buy a course.",
          more: (
            <ol>
              <li>Choose <strong>Sign in</strong> at the top of the page, then <strong>Create an account</strong>.</li>
              <li>About you: your full name, whether you study or work, and a few related details.</li>
              <li>Your account: your email address and a password.</li>
              <li>Verify email: enter the 6-digit code from the email we send you.</li>
            </ol>
          ),
        },
        {
          id: "sign-in",
          q: "How do I sign in to DGXLearner?",
          a: "Sign in with the email address and password you used when you created your account. Your courses and progress are saved to that account, so you can sign in on any device and carry on where you left off. If you have forgotten your password, you can reset it with a code.",
        },
        {
          id: "reset-password",
          q: "How do I reset my DGXLearner password?",
          a: "On the sign-in page, choose Forgot password and enter the email address of your account. If an account exists for that email, DGXLearner sends a 6-digit code to it. Type in the code, then choose a new password. Your courses and progress stay as they were.",
          more: (
            <ol>
              <li>Choose <strong>Forgot password?</strong> on the sign-in page.</li>
              <li>Enter the email address of your account.</li>
              <li>Type in the 6-digit code from the email, then set a new password.</li>
            </ol>
          ),
        },
      ],
    },
    {
      id: "buying",
      title: "Buying a course",
      items: [
        {
          id: "how-to-buy",
          q: "How do I buy a course on DGXLearner?",
          a: paymentsOpen
            ? "Open the course page and choose Buy course. Sign in if asked, add a coupon code if you have one, and pay through the Razorpay checkout window. As soon as the payment is confirmed, the course is added to your account and you can start watching straight away."
            : "Open the course page and choose Buy course, then sign in if asked. Online payment through Razorpay isn't open yet, so paid checkout is closed for now; until it opens, use the contact page to ask about access. A coupon that covers the full price already works and enrols you straight away.",
          more: paymentsOpen ? (
            <ol>
              <li>Open the course and choose <strong>Buy course</strong>.</li>
              <li>Sign in, or create a free account.</li>
              <li>Optional: enter a coupon code and choose <strong>Apply</strong>.</li>
              <li>Pay in the Razorpay window. The course then appears under Home.</li>
            </ol>
          ) : undefined,
        },
        {
          id: "payment-methods",
          q: "How do I pay for a DGXLearner course?",
          a: paymentsOpen
            ? "Payments are processed by Razorpay, a payment gateway for India, in Indian rupees. The Razorpay checkout window shows the payment methods available to you. DGXLearner never sees or stores your payment details; Razorpay handles them."
            : "Payments for DGXLearner courses go through Razorpay, a payment gateway for India, in Indian rupees. Online payment isn't open yet, so paid checkout is closed for now. When it opens, the Razorpay checkout window will show the payment methods available to you.",
        },
        {
          id: "one-time-payment",
          q: "Is a DGXLearner course a one-time payment or a subscription?",
          a: "A course is a one-time payment. There is no subscription and nothing renews: the price on the course page is the full price for that course, and once you have bought it, your access doesn't expire. Each course is bought separately.",
        },
        {
          id: "coupons",
          q: "How do coupon codes work on DGXLearner?",
          a: "Enter the code on the checkout page and choose Apply to see the new total before you pay. A coupon takes a percentage or a fixed amount off, and some cover the full price, in which case you are enrolled straight away without paying. A coupon can have dates, a usage limit or only apply to certain courses.",
        },
      ],
    },
    {
      id: "access",
      title: "Access and refunds",
      items: [
        {
          id: "access-period",
          q: "How long do I have access to a DGXLearner course?",
          a: "Access doesn't expire. Once you have bought or enrolled in a course, it stays in your account with no end date, and you can rewatch it as often as you like. Access only ends if the purchase is refunded, or if it is removed for breaking the terms, such as sharing your account.",
          more: (
            <p>
              See the <Link href="/terms" className={link}>terms of use</Link>.
            </p>
          ),
        },
        {
          id: "refunds",
          q: "Can I get a refund for a DGXLearner course?",
          a: "Refunds follow the DGXLearner refund policy, which explains when you can ask and how. Approved refunds are paid back to your original payment method through Razorpay, and your access to that course ends when the refund is issued.",
          more: (
            <p>
              Read the <Link href="/refunds" className={link}>refund and cancellation policy</Link>.
            </p>
          ),
        },
      ],
    },
    {
      id: "learning",
      title: "Progress, quizzes and tests",
      items: [
        {
          id: "progress",
          q: "How is my progress tracked on DGXLearner?",
          a: "DGXLearner saves your progress to your account as you go. A video is marked as watched once you have played at least 95% of it; skipped parts don't count. Practice quizzes and graded tests are marked complete when you reach their pass mark. A course is complete when every item in it is done.",
        },
        {
          id: "quiz-vs-test",
          q: "What is the difference between a practice quiz and a graded test?",
          a: "A practice quiz is for learning: retry it as often as you like, and after each attempt you see the right answers and any explanations. A graded test checks what you know: it opens only after every video before it is watched, allows two attempts per day, and shows your score but not the answers.",
          more: (
            <div className="overflow-x-auto rounded-[8px] border border-line bg-surface">
              <table className="w-full min-w-[440px] border-collapse text-left text-[14px] leading-5">
                <thead>
                  <tr className="border-b border-line bg-paper/60">
                    <th scope="col" className="px-4 py-2.5 font-medium"><span className="sr-only">Rule</span></th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Practice quiz</th>
                    <th scope="col" className="px-4 py-2.5 font-medium">Graded test</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Attempts", "Unlimited", "2 per day (India time)"],
                    ["When it opens", "Any time", "After every video before it is watched"],
                    ["After you submit", "Score, right answers and explanations", "Score only"],
                    ["Completes when", "You reach the pass mark", "You reach the pass mark"],
                  ].map(([rule, quiz, test]) => (
                    <tr key={rule} className="border-b border-line last:border-b-0">
                      <th scope="row" className="px-4 py-2.5 align-top font-normal text-muted">{rule}</th>
                      <td className="px-4 py-2.5 align-top">{quiz}</td>
                      <td className="px-4 py-2.5 align-top">{test}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          id: "pass-mark",
          q: "What score do I need to pass a quiz or test?",
          a: "Each quiz and test has its own pass mark, set for that course and shown next to it in the course outline, for example “pass 70%”. Your score is the share of points you earned. Reaching the pass mark completes the quiz or test; below it, you can try again.",
        },
        {
          id: "test-locked",
          q: "Why is a graded test locked?",
          a: "A graded test opens only after you have finished every video that comes before it in the course. If it is locked, go back and watch the remaining videos; a video counts once you have played at least 95% of it, and skipped parts don't count. When they are all watched, the test opens.",
        },
        {
          id: "test-failed",
          q: "What happens if I fail a graded test?",
          a: "You can try again. Each graded test allows two attempts per day, counted by the India calendar day, so if you use both, you can try again after midnight India time. Practice quizzes have no limit, which makes them a good way to prepare before your next attempt.",
        },
      ],
    },
    {
      id: "devices",
      title: "Devices and contact",
      items: [
        {
          id: "which-devices",
          q: "Which devices can I use DGXLearner on?",
          a: "DGXLearner works in a web browser on phones, tablets and computers, so there is nothing to install. Sign in with the same account on any device and your progress comes with you. Videos play from YouTube inside the lesson page, so you need an internet connection to watch.",
        },
        {
          id: "contact",
          q: "How do I contact DGXAI?",
          a: "Use the DGXLearner contact page for questions about a course, a payment, a coupon or your account. It lists the support email and business details for DGXAI, the team that runs DGXLearner.",
          more: (
            <p>
              <Link href="/contact" className={link}>Go to the contact page</Link>
            </p>
          ),
        },
      ],
    },
  ];

  if (roadmap && roadmapFacts) {
    const { course } = roadmap;
    const courseLink = (
      <p>
        See <Link href={`/courses/${course.slug}`} className={link}>{course.title}</Link> for the full outline and price.
      </p>
    );
    const glossaryLink = (id: string, label: string) => (
      <p>
        <Link href={`/learn/glossary#${id}`} className={link}>{label} in the glossary</Link> ·{" "}
        <Link href={`/courses/${course.slug}`} className={link}>the {course.title} course</Link>
      </p>
    );
    groups.push({
      id: "ai-engineering",
      title: "Learning AI engineering",
      items: [
        {
          id: "roadmap-what",
          q: `What is the ${course.title} course?`,
          a: `${course.summary} It is a week-by-week path for developers who can already code. It costs ${roadmapFacts.price}, paid once, with lifetime access.`,
          more: courseLink,
        },
        {
          id: "roadmap-topics",
          q: "What does an AI engineer need to learn?",
          a: `${course.title} covers, in order: ${roadmapFacts.learn.map((l) => l.title.replace(/^week\s*\d+\s*·\s*/i, "")).join("; ")}. Each week has a project to build, and the last week ends with a capstone.`,
          more: courseLink,
        },
        {
          id: "roadmap-six-weeks",
          q: "Can I learn AI engineering in 6 weeks?",
          a: `${course.title} is planned as ${roadmapFacts.extras?.pace?.toLowerCase() ?? "six weeks"}, for developers who can already code. By the end you build a capstone that combines RAG, agents, tools, MCP and evaluation. You can go slower if you need to, because access doesn't expire.`,
          more: courseLink,
        },
        {
          id: "roadmap-prerequisites",
          q: "Do I need to know Python or machine learning first?",
          a: `For ${course.title}, you need basic programming: you should already be able to write and run code. You don't need a machine learning background. Week 1 covers the Python that AI work needs, including NumPy, notebooks and plotting, before moving on to neural networks.`,
          more: courseLink,
        },
        {
          id: "what-is-rag",
          q: "What is RAG (retrieval-augmented generation)?",
          a: `${definition("rag")} Weeks 3 and 4 of ${course.title} cover building a RAG assistant with citations, then evaluating and improving it.`,
          more: glossaryLink("rag", "RAG"),
        },
        {
          id: "what-is-an-ai-agent",
          q: "What is an AI agent?",
          a: `${definition("ai-agent")} Week ${week("ai-agent")} of ${course.title} covers agents, tools, LangGraph and multi-agent systems.`,
          more: glossaryLink("ai-agent", "AI agent"),
        },
        {
          id: "what-is-mcp",
          q: "What is MCP (Model Context Protocol)?",
          a: `${definition("mcp")} Week ${week("mcp")} of ${course.title} covers MCP alongside context engineering and guardrails.`,
          more: glossaryLink("mcp", "MCP"),
        },
      ],
    });
  }

  const all = groups.flatMap((g) => g.items);

  return (
    <main className="site-container flex flex-col gap-10 pt-8 pb-16 sm:pt-12 sm:pb-24">
      <JsonLd data={faqJsonLd(all)} />
      <div className="flex max-w-[72ch] flex-col gap-3">
        <h1 className="text-display font-semibold tracking-[-0.01em]">Frequently asked questions</h1>
        <p className="text-[16px] leading-7 text-ink-2 sm:text-[17px]">
          Short answers about DGXLearner, the course platform from DGXAI: your account, buying a course, access and
          refunds, and how progress, quizzes and graded tests work.
        </p>
      </div>

      <nav aria-label="FAQ topics" className="flex flex-wrap gap-2">
        {groups.map((g) => (
          <a
            key={g.id}
            href={`#${g.id}`}
            className="inline-flex min-h-9 items-center rounded-[6px] border border-line bg-surface px-3 text-[14px] hover:border-line-strong hover:text-accent-text"
          >
            {g.title}
          </a>
        ))}
      </nav>

      {groups.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="flex scroll-mt-24 flex-col gap-6 border-t border-line pt-8">
          <h2 id={`${g.id}-title`} className="text-title font-semibold">{g.title}</h2>
          <FaqList items={g.items} />
        </section>
      ))}
    </main>
  );
}
