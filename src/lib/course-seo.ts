import { completionRules, plural, structureLabel, type CourseFacts } from "@/lib/course-facts";
import { formatTotalDuration } from "@/lib/youtube";
import { ORG_ID, ORG_NAME, SITE_URL, absoluteUrl, fitDescription } from "@/lib/seo";
import type { Course } from "@/lib/types";

/** Meta description for a course page: its summary plus short facts, 160 characters at most. */
export function courseDescription(course: Course, f: CourseFacts): string {
  const base = course.summary || course.description.split(/\n\s*\n/)[0] || course.title;
  return fitDescription([
    base,
    `${structureLabel(f).replace(/ · /g, ", ")}.`,
    course.price > 0 ? `${f.price}, lifetime access.` : "Free, lifetime access.",
    "From DGXAI.",
  ]);
}

/** The short "how completion works" answer, in one paragraph. */
export function completionSummary(f: CourseFacts): string {
  return completionRules(f).join(" ");
}

export function courseFaq(course: Course, f: CourseFacts, paymentsOpen: boolean): Array<{ id: string; q: string; a: string }> {
  const t = course.title;
  const items: Array<{ id: string; q: string; a: string }> = [];

  items.push({
    id: "faq-what",
    q: `What will I learn in ${t}?`,
    a: `${course.summary || course.description.split(/\n\s*\n/)[0]} The course has ${structureLabel(f).replace(/ · /g, ", ")}, and you can work through it at your own pace.`,
  });

  if (f.totalSeconds || f.extras?.pace) {
    const parts = [
      f.extras?.pace ? `The course plan suggests ${f.extras.pace.charAt(0).toLowerCase()}${f.extras.pace.slice(1)}.` : null,
      f.totalSeconds ? `It has ${formatTotalDuration(f.totalSeconds)} of video in ${plural(f.items, "item", "items")}.` : `It has ${plural(f.items, "item", "items")} in ${plural(f.modules, "module", "modules")}.`,
      "Access doesn't expire, so you can take longer if you need to.",
    ];
    items.push({ id: "faq-how-long", q: `How long does ${t} take?`, a: parts.filter(Boolean).join(" ") });
  }

  items.push({
    id: "faq-price",
    q: `How much does ${t} cost?`,
    a:
      course.price === 0
        ? `${t} is free. Create a DGXLearner account, open the course and choose Enroll for free. Access doesn't expire.`
        : `${t} costs ${f.price}, paid once. There is no subscription and access doesn't expire. Payment goes through Razorpay, and you can apply a coupon code at checkout.` +
          (paymentsOpen ? "" : " Online payment isn't open yet; until it is, use the contact page to ask about access."),
  });

  if (f.previews > 0 && course.price > 0) {
    items.push({
      id: "faq-preview",
      q: `Can I try ${t} before buying?`,
      a: `Yes. ${f.previews === 1 ? "One video is a free preview" : `${f.previews} videos are free previews`}. Create a free DGXLearner account, open the course and play any video marked Free preview.`,
    });
  }

  if (f.extras?.audience?.length) {
    items.push({
      id: "faq-who",
      q: `Who is ${t} for?`,
      a: [...f.extras.audience, ...(f.extras.prerequisites ?? [])].join(" "),
    });
  }

  items.push({
    id: "faq-complete",
    q: `How do I complete ${t}?`,
    a:
      f.quizzes || f.tests
        ? completionSummary(f)
        : `Watch every video. ${completionSummary(f)} This course has no practice quizzes or graded tests at the moment.`,
  });

  return items.slice(0, 6);
}

export function courseJsonLd(course: Course, f: CourseFacts, opts: { published: boolean }) {
  const url = absoluteUrl(`/courses/${course.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    "@id": `${url}#course`,
    name: course.title,
    description: course.summary || course.description.split(/\n\s*\n/)[0],
    url,
    inLanguage: "en",
    provider: { "@type": "Organization", "@id": ORG_ID, name: ORG_NAME, url: SITE_URL },
    publisher: { "@id": ORG_ID },
    ...(course.thumbnail_url ? { image: course.thumbnail_url } : {}),
    teaches: f.teaches,
    ...(f.extras?.prerequisites?.length ? { coursePrerequisites: f.extras.prerequisites } : {}),
    ...(f.extras?.level ? { educationalLevel: f.extras.level } : {}),
    ...(f.extras?.audience?.length ? { audience: { "@type": "Audience", audienceType: f.extras.audience.join(" ") } } : {}),
    // timeRequired / courseWorkload are left out: lesson durations aren't stored for this course yet.
    // TODO(owner): once every video has a duration, CourseFacts.totalSeconds fills timeRequired below.
    ...(f.totalSeconds ? { timeRequired: `PT${Math.round(f.totalSeconds / 60)}M` } : {}),
    syllabusSections: f.learn.map((l) => ({
      "@type": "Syllabus",
      name: l.title,
      ...(l.detail ? { description: l.detail } : {}),
    })),
    dateModified: course.updated_at,
    ...(opts.published
      ? {
          offers: [
            {
              "@type": "Offer",
              price: (course.price / 100).toFixed(2),
              priceCurrency: course.currency || "INR",
              availability: "https://schema.org/InStock",
              url,
              category: course.price === 0 ? "Free" : "Paid",
            },
          ],
        }
      : {}),
    hasCourseInstance: [{ "@type": "CourseInstance", courseMode: "online", inLanguage: "en" }],
  };
}
