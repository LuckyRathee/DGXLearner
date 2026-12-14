import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, StatusLabel } from "@/components/ui";
import { formatAmount } from "@/lib/money";
import type { Order } from "@/lib/types";
import { NameForm } from "./name-form";
import { DetailsForm } from "./details-form";
import { signOut } from "@/app/login/actions";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function AccountPage() {
  const profile = await requireUser("/account");
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, courses(slug)")
    .eq("user_id", profile.id)
    .in("status", ["paid", "refunded"])
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as Array<Order & { courses: { slug: string } | null }>;

  return (
    <main className="site-container flex flex-col gap-8 pt-8 pb-16 sm:gap-10 sm:pt-12 sm:pb-24">
      <h1 className="text-display font-semibold tracking-[-0.01em]">Account</h1>

      <div className="grid items-start gap-8 sm:gap-10 lg:grid-cols-[minmax(300px,400px)_minmax(0,1fr)] lg:gap-12">

      <section className="flex flex-col gap-4 lg:sticky lg:top-24">
        <h2 className="text-title font-semibold">Profile</h2>
        <Card className="flex flex-col gap-5 p-5">
          <NameForm initial={profile.full_name ?? ""} />
          <div className="flex flex-col gap-1">
            <span className="text-small font-medium">Email</span>
            <span className="break-all text-muted">{profile.email}</span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-small font-medium">Password</span>
            <Link href={`/forgot-password?email=${encodeURIComponent(profile.email)}`} className="self-start text-small text-muted underline hover:text-ink">
              Change password
            </Link>
          </div>
        </Card>
        <h2 className="mt-4 text-title font-semibold">About you</h2>
        <Card className="p-5">
          <DetailsForm
            initial={{
              profession: profile.profession ?? "",
              institution: profile.institution ?? "",
              study_program: profile.study_program ?? "",
              study_year: profile.study_year ?? "",
              organization: profile.organization ?? "",
              job_title: profile.job_title ?? "",
              city: profile.city ?? "",
            }}
          />
        </Card>
      </section>

      <section className="flex min-w-0 flex-col gap-4">
        <h2 className="text-title font-semibold">Purchases</h2>
        {orders.length ? (
          <div className="overflow-x-auto">
            <table className="rtable w-full md:min-w-[560px] border-separate border-spacing-0 overflow-clip rounded-[8px] border border-line bg-surface text-small">
              <thead>
                <tr className="label-mono text-[11px] text-muted">
                  <th scope="col" className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Course</th>
                  <th scope="col" className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Date</th>
                  <th scope="col" className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Coupon</th>
                  <th scope="col" className="border-b border-line bg-paper px-4 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="border-b border-line bg-paper px-4 py-3 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="num">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="rt-main border-b border-line px-4 py-3">
                      {o.courses ? <Link href={`/courses/${o.courses.slug}`} className="font-medium hover:text-accent-text">{o.course_title}</Link> : o.course_title}
                    </td>
                    <td data-label="Date" className="border-b border-line px-4 py-3 text-muted">{date.format(new Date(o.paid_at ?? o.created_at))}</td>
                    <td data-label="Coupon" className="border-b border-line px-4 py-3 font-mono text-muted">{o.coupon_code ?? "—"}</td>
                    <td data-label="Amount" className="border-b border-line px-4 py-3 text-right font-mono">{formatAmount(o.amount)}</td>
                    <td data-label="Status" className="border-b border-line px-4 py-3"><StatusLabel status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted">No purchases yet. <Link href="/courses" className="underline hover:text-ink">Browse courses</Link>.</p>
        )}
        <p className="text-small text-muted">Payment receipts are emailed by Razorpay. Need help with a payment? <Link href="/contact" className="underline hover:text-ink">Contact us</Link>.</p>
      </section>
      </div>

      <form action={signOut}>
        <button type="submit" className="text-small text-muted underline hover:text-ink">Sign out</button>
      </form>
    </main>
  );
}
