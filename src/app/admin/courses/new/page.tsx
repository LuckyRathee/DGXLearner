import { requireAdmin } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { CourseForm } from "../course-form";
import { createCourse } from "../actions";

export const metadata: Metadata = { title: "New course" };

export default async function NewCoursePage() {
  await requireAdmin();
  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <Link href="/admin/courses" className="text-small text-muted hover:text-ink">← Courses</Link>
      <PageHeader title="New course" description="It's saved as a draft. You'll add lessons on the next screen." />
      <CourseForm action={createCourse} submitLabel="Create course" />
    </div>
  );
}
