import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourseBySlug, hasAccess } from "@/lib/data";
import { Card, Cover } from "@/components/ui";
import { formatTotalDuration } from "@/lib/youtube";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ code?: string }> };

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { code } = await searchParams;
  const profile = await requireUser(`/checkout/${slug}`);
  const data = await getCourseBySlug(slug);
  if (!data || data.course.status !== "published") notFound();
  const { course, lessons } = data;
  if (await hasAccess(profile.id, course.id, profile.role === "admin")) redirect(`/courses/${slug}`);
  const total = lessons.reduce((s, l) => s + (l.duration_seconds ?? 0), 0);

  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 pt-8 pb-24 sm:px-8">
      <Link href={`/courses/${slug}`} className="text-small text-muted hover:text-ink">← Back to course</Link>
      <h1 className="text-display font-semibold tracking-[-0.01em]">Checkout</h1>
      <Card className="flex max-w-[620px] flex-wrap items-center gap-5 p-4">
        {course.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={course.thumbnail_url} alt="" className="aspect-video w-44 rounded-[6px] object-cover" />
        ) : (
          <Cover title={course.title} size="sm" className="w-44" />
        )}
        <div className="flex flex-col gap-1">
          <span className="text-heading font-medium">{course.title}</span>
          <span className="label-mono num text-muted">
            {lessons.length} lessons{total ? ` · ${formatTotalDuration(total)}` : ""}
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
