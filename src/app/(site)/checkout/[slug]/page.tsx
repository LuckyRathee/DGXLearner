import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug, hasAccess } from "@/lib/data";
import { countLabel } from "@/components/curriculum-list";
import { Card, Cover } from "@/components/ui";
import { videoSeconds } from "@/lib/curriculum";
import { formatTotalDuration } from "@/lib/youtube";
import { CheckoutForm } from "./checkout-form";
import { noIndex } from "@/lib/seo";

export const metadata: Metadata = { title: "Checkout", robots: noIndex };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ code?: string }> };

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { code } = await searchParams;
  const profile = await requireUser(`/checkout/${slug}`);
  const data = await getCourseBySlug(slug);
  if (!data || data.course.status !== "published") notFound();
  const { course, lessons } = data;
  if (await hasAccess(profile.id, course.id, profile.role === "admin")) redirect(`/courses/${slug}`);
  const total = videoSeconds(lessons);

  return (
    <main className="site-container flex flex-col gap-8 pt-5 pb-16 sm:pt-8 sm:pb-24">
      <Link href={`/courses/${slug}`} className="text-small text-muted hover:text-ink">← Back to course</Link>
      <h1 className="text-display font-semibold tracking-[-0.01em]">Checkout</h1>
      <Card className="flex max-w-[620px] items-center gap-4 p-3 sm:gap-5 sm:p-4">
        {course.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnail_url} alt="" className="aspect-video w-24 shrink-0 rounded-[6px] object-cover sm:w-44" />
        ) : (
          <Cover title={course.title} size="sm" className="w-24 shrink-0 sm:w-44" />
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-heading font-medium">{course.title}</span>
          <span className="label-mono num text-muted">
            {countLabel(lessons)}{total ? ` · ${formatTotalDuration(total)} of video` : ""}
          </span>
          <span className="text-small text-muted">Lifetime access</span>
        </div>
      </Card>
      <CheckoutForm courseId={course.id} price={course.price} initialCode={code} />
      <p className="max-w-[68ch] text-small text-muted">
        By paying you agree to our <Link href="/terms" className="underline hover:text-ink">Terms</Link> and{" "}
        <Link href="/refunds" className="underline hover:text-ink">Refund policy</Link>.
      </p>
    </main>
  );
}
