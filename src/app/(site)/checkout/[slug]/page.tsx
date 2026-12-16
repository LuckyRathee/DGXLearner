import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { courseFacts, durationLabel, plural } from "@/lib/course-facts";
import { getCourseBySlug, hasAccess } from "@/lib/data";
import { env } from "@/lib/env";
import { recoverPayment } from "@/lib/fulfill";
import { absoluteUrl, noIndex } from "@/lib/seo";
import { Cover } from "@/components/ui";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: noIndex };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ code?: string }> };

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { code } = await searchParams;
  const profile = await requireUser(`/checkout/${slug}`);
  const data = await getCourseBySlug(slug);
  if (!data || data.course.status !== "published") notFound();
  const { course, curriculum } = data;
  if (await hasAccess(profile.id, course.id, profile.role === "admin")) redirect(`/courses/${slug}`);
  if (await recoverPayment(profile.id, course.id)) redirect(`/courses/${slug}?welcome=1`);

  const facts = courseFacts(course, curriculum);
  const length = durationLabel(facts);
  const included = [
    facts.videos ? plural(facts.videos, "video lesson", "video lessons") + (length ? `, ${length}` : "") : null,
    facts.quizzes ? `${plural(facts.quizzes, "practice quiz", "practice quizzes")} with the answers explained` : null,
    facts.tests ? `${plural(facts.tests, "graded test", "graded tests")} to check what you know` : null,
    "Progress saved to your account, on any device",
    "Lifetime access, with no renewals",
  ].filter((x) => x !== null);
  const steps = course.price
    ? ["Pay with UPI, card, netbanking or a wallet.", "The course opens in your account straight away.", "Start the first lesson whenever you like."]
    : ["Press Get access.", "The course opens in your account straight away.", "Start the first lesson whenever you like."];

  return (
    <main className="site-container flex flex-col gap-6 pt-5 pb-16 sm:gap-8 sm:pt-8 sm:pb-24">
      <Link href={`/courses/${slug}`} className="self-start text-small text-muted hover:text-ink">← Back to course</Link>
      <h1 className="text-display font-semibold tracking-[-0.01em]">Checkout</h1>

      {/* Phones and tablets: course, then the order panel, then details. Desktop: the panel stays in view on the right. */}
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-y-10 2xl:grid-cols-[minmax(0,1fr)_440px] 2xl:gap-x-16">
        <section aria-label="Course" className="flex min-w-0 items-center gap-4 sm:gap-6">
          {course.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={course.thumbnail_url} alt="" className="aspect-video w-32 shrink-0 rounded-[6px] object-cover sm:w-64 sm:rounded-[8px]" />
          ) : (
            <Cover title={course.title} size="sm" className="w-32 shrink-0 sm:w-64" />
          )}
          <div className="flex min-w-0 flex-col gap-1.5">
            {course.subject ? <span className="text-small text-muted">{course.subject}</span> : null}
            <h2 className="text-heading font-semibold tracking-[-0.01em] break-words sm:text-title">{course.title}</h2>
            {course.summary ? <p className="hidden max-w-[56ch] text-ink-2 sm:block">{course.summary}</p> : null}
          </div>
        </section>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <CheckoutForm
            courseId={course.id}
            price={course.price}
            initialCode={code}
            email={profile.email}
            logoUrl={absoluteUrl("/apple-icon")}
            payments={!env.razorpayConfigured() ? "closed" : env.razorpayKeyId().startsWith("rzp_test_") ? "test" : "open"}
          />
        </div>

        <div className="grid min-w-0 content-start gap-x-10 gap-y-8 border-t border-line pt-8 sm:grid-cols-2">
          <section aria-labelledby="included" className="flex flex-col gap-3.5">
            <h2 id="included" className="text-heading font-semibold">What you get</h2>
            <ul className="flex flex-col gap-2.5">
              {included.map((line) => (
                <li key={line} className="num flex gap-2.5 text-ink-2">
                  <Check className="mt-1 size-4 shrink-0 text-accent" strokeWidth={2.25} aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="next" className="flex flex-col gap-3.5">
            <h2 id="next" className="text-heading font-semibold">What happens next</h2>
            <ol className="flex flex-col gap-2.5">
              {steps.map((line, i) => (
                <li key={line} className="flex gap-2.5 text-ink-2">
                  <span className="num w-4 shrink-0 font-mono text-[14px] text-accent-text" aria-hidden="true">{i + 1}</span>
                  {line}
                </li>
              ))}
            </ol>
            <p className="text-small text-muted">
              Need help? <Link href="/contact" className="underline hover:text-ink">Contact us</Link> or read the{" "}
              <Link href="/refunds" className="underline hover:text-ink">refund policy</Link>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
