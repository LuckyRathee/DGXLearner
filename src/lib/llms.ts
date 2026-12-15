import "server-only";
import { completionRules, durationLabel, passMarkLabel, structureLabel, courseFacts } from "@/lib/course-facts";
import type { PublicCourse } from "@/lib/public-courses";
import { absoluteUrl } from "@/lib/seo";
import type { Post } from "@/lib/types";

export const TEXT_HEADERS = { "Content-Type": "text/plain; charset=utf-8" };

const SUMMARY =
  "DGXLearner is the online course platform of DGXAI. It offers practical courses for the tech industry, starting with AI engineering, for learners in India: video lessons in a fixed order, progress tracking, practice quizzes and graded tests where a course includes them, a one-time price in Indian rupees paid through Razorpay, and lifetime access.";

/** llms.txt in the llmstxt.org format: H1, blockquote summary, then sections of links. */
export function llmsTxt(courses: PublicCourse[], posts: Post[]): string {
  const lines = [
    "# DGXLearner",
    "",
    `> ${SUMMARY}`,
    "",
    "Courses are bought one at a time with a one-time payment; there is no subscription. Sign-in is by email and password, with a 6-digit email code to confirm a new account or reset a password.",
    "",
    "## Courses",
    "",
    ...(courses.length
      ? courses.map(({ course, curriculum }) => {
          const f = courseFacts(course, curriculum);
          return `- [${course.title}](${absoluteUrl(`/courses/${course.slug}`)}): ${course.summary || course.title} ${structureLabel(f)}; ${f.price}.`;
        })
      : [`- [All courses](${absoluteUrl("/courses")}): the current course catalogue.`]),
    "",
    ...(posts.length
      ? ["## Blog", "", ...posts.map((p) => `- [${p.title}](${absoluteUrl(`/blog/${p.slug}`)}): ${p.excerpt}`), ""]
      : []),
    "## Key pages",
    "",
    `- [Home](${absoluteUrl("/")}): what DGXLearner offers, with its courses compared side by side`,
    `- [All courses](${absoluteUrl("/courses")}): every published DGXLearner course with its price`,
    `- [About DGXAI and DGXLearner](${absoluteUrl("/about")}): who runs the platform and how courses are taught`,
    `- [Frequently asked questions](${absoluteUrl("/faq")}): accounts, payments, coupons, refunds, access, progress, quizzes and graded tests`,
    `- [AI engineering glossary](${absoluteUrl("/learn/glossary")}): definitions of the terms the courses cover`,
    `- [Full course details](${absoluteUrl("/llms-full.txt")}): plain-text outline of every published course`,
    "",
    "## Policies",
    "",
    `- [Terms of use](${absoluteUrl("/terms")})`,
    `- [Privacy policy](${absoluteUrl("/privacy")})`,
    `- [Refund and cancellation policy](${absoluteUrl("/refunds")})`,
    `- [Contact](${absoluteUrl("/contact")})`,
    "",
  ];
  return lines.join("\n");
}

/** Plain-text detail for every published course, built from the same data as the course pages. */
export function llmsFullTxt(courses: PublicCourse[]): string {
  const out: string[] = [
    "# DGXLearner: full course details",
    "",
    `> ${SUMMARY}`,
    "",
    `Source: ${absoluteUrl("/llms-full.txt")}. Course pages: ${absoluteUrl("/courses")}. FAQ: ${absoluteUrl("/faq")}.`,
    "",
  ];
  if (!courses.length) out.push("No courses are published right now.", "");
  for (const { course, curriculum } of courses) {
    const f = courseFacts(course, curriculum);
    const duration = durationLabel(f);
    const passMarks = passMarkLabel(f);
    out.push(
      `## ${course.title}`,
      "",
      `URL: ${absoluteUrl(`/courses/${course.slug}`)}`,
      `Summary: ${course.summary || "(none)"}`,
      `Price: ${course.price === 0 ? "Free" : `${f.price} (one-time payment, Indian rupees, through Razorpay; coupons accepted at checkout)`}`,
      "Access: lifetime, no expiry date",
      `Structure: ${structureLabel(f)}`,
      ...(course.subject ? [`Subject: ${course.subject}`] : []),
      ...(duration ? [`Length: ${duration}`] : []),
      ...(f.extras?.pace ? [`Suggested pace: ${f.extras.pace}`] : []),
      ...(f.extras?.level ? [`Level: ${f.extras.level}`] : []),
      ...(passMarks ? [`Pass mark: ${passMarks}`] : []),
      ...(f.previews ? [`Free preview videos: ${f.previews} (free account needed)`] : []),
      `Language: ${f.language}`,
      "Format: online, self-paced, in a web browser",
      "Provider: DGXAI",
      `Last updated: ${course.updated_at.slice(0, 10)}`,
      "",
    );
    if (course.description) out.push("### Description", "", course.description.trim(), "");
    if (f.learn.length) {
      out.push("### What you'll learn", "");
      for (const l of f.learn) out.push(`- ${l.title}${l.detail ? `: ${l.detail}` : ""}`);
      out.push("");
    }
    if (f.extras?.audience?.length) out.push("### Who this course is for", "", ...f.extras.audience.map((a) => `- ${a}`), "");
    if (f.extras?.prerequisites?.length) out.push("### Prerequisites", "", ...f.extras.prerequisites.map((p) => `- ${p}`), "");
    out.push("### Course structure", "");
    curriculum.modules.forEach((node, i) => {
      out.push(`Module ${i + 1}: ${node.module.title}`);
      node.all.forEach((l) => {
        const kind = l.kind === "quiz" ? `practice quiz, pass ${l.pass_percent}%` : l.kind === "test" ? `graded test, pass ${l.pass_percent}%` : "video";
        out.push(`- ${l.title} (${kind}${l.is_preview && l.kind === "video" ? ", free preview" : ""})`);
      });
    });
    out.push("", "### How completion works", "", ...completionRules(f).map((r) => `- ${r}`), "");
  }
  return out.join("\n");
}
