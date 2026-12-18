import { completionRules, plural, structureLabel, type CourseFacts } from "@/lib/course-facts";
import { formatTotalDuration } from "@/lib/youtube";
import { HOME_URL, ORG_ID, PARENT_NAME, PARENT_ORG, SITE_NAME, absoluteUrl, fitDescription, type JsonLdNode } from "@/lib/seo";
import type { Course } from "@/lib/types";

/**
 * Meta description for a course page: its summary plus short facts, 160 characters at most. The cap stays at 160
 * (not the usual 155) so a long summary still keeps the price.
 */
export function courseDescription(course: Course, f: CourseFacts): string {
  const base = course.summary || course.description.split(/\n\s*\n/)[0] || course.title;
  return fitDescription(
    [
      base,
      `${structureLabel(f).replace(/ · /g, ", ")}.`,
      course.price > 0 ? `${f.price}, lifetime access.` : "Free, lifetime access.",
      `From ${SITE_NAME}.`,
    ],
    160,
  );
}

/** "5 modules, 16 videos, 4 practice quizzes and 5 graded tests" */
function structureSentence(f: CourseFacts): string {
  const parts = structureLabel(f).split(" · ");
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
}

/**
 * One quotable sentence that answers "what is this course?" from the course's own facts: who offers it,
 * its structure and length, its price and access. Shown under the summary and used as the Course abstract.
 */
export function courseAtAGlance(course: Course, f: CourseFacts): string {
  const length = f.totalSeconds ? ` (${formatTotalDuration(f.totalSeconds)} of video)` : "";
  const price = course.price === 0 ? "It is free" : `It costs ${f.price}, paid once,`;
  return (
    `${course.title} is a self-paced online course from ${SITE_NAME}, part of ${PARENT_NAME}, with ${structureSentence(f)}${length}. ` +
    `${price} with lifetime access. Language: ${f.language}.`
  );
}

/** schema.org language codes for the course's stated language. */
function courseLanguages(f: CourseFacts): string | string[] {
  return /hindi/i.test(f.language) ? ["en", "hi"] : "en";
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
        ? `${t} is free. Create a ${SITE_NAME} account, open the course and choose Enroll for free. Access doesn't expire.`
        : `${t} costs ${f.price}, paid once. There is no subscription and access doesn't expire. Payment goes through Razorpay, and you can apply a coupon code at checkout.` +
          (paymentsOpen ? "" : " Online payment isn't open yet; until it is, use the contact page to ask about access."),
  });

  if (f.previews > 0 && course.price > 0) {
    items.push({
      id: "faq-preview",
      q: `Can I try ${t} before buying?`,
      a: `Yes. ${f.previews === 1 ? "One video is a free preview" : `${f.previews} videos are free previews`}. Create a free ${SITE_NAME} account, open the course and play any video marked Free preview.`,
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

/** The Course node for the page's @graph. Linked to the page (`#webpage`) and to DGX Learner as provider. */
export function courseJsonLd(course: Course, f: CourseFacts, opts: { published: boolean }): JsonLdNode {
  const url = absoluteUrl(`/courses/${course.slug}`);
  const languages = courseLanguages(f);
  const workload = f.totalSeconds ? `PT${Math.round(f.totalSeconds / 60)}M` : null;
  return {
    "@type": "Course",
    "@id": `${url}#course`,
    name: course.title,
    description: course.summary || course.description.split(/\n\s*\n/)[0],
    abstract: courseAtAGlance(course, f),
    url,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    inLanguage: languages,
    provider: {
      "@type": "EducationalOrganization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: HOME_URL,
      parentOrganization: { ...PARENT_ORG },
    },
    publisher: { "@id": ORG_ID },
    ...(course.thumbnail_url ? { image: course.thumbnail_url } : {}),
    teaches: f.teaches,
    ...(course.subject ? { about: course.subject } : {}),
    ...(f.extras?.prerequisites?.length ? { coursePrerequisites: f.extras.prerequisites } : {}),
    ...(f.extras?.level ? { educationalLevel: f.extras.level } : {}),
    ...(f.extras?.audience?.length ? { audience: { "@type": "Audience", audienceType: f.extras.audience.join(" ") } } : {}),
    ...(workload ? { timeRequired: workload } : {}),
    syllabusSections: f.learn.map((l) => ({
      "@type": "Syllabus",
      name: l.title,
      ...(l.detail ? { description: l.detail } : {}),
    })),
    dateModified: course.updated_at,
    isAccessibleForFree: course.price === 0,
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
              seller: { "@id": ORG_ID },
            },
          ],
        }
      : {}),
    hasCourseInstance: [
      {
        "@type": "CourseInstance",
        courseMode: "online",
        inLanguage: languages,
        ...(workload ? { courseWorkload: workload } : {}),
      },
    ],
  };
}
