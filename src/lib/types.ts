export type Role = "learner" | "admin";
export type CourseStatus = "draft" | "published" | "archived";
export type OrderStatus = "created" | "paid" | "failed" | "refunded";
export type EnrollmentSource = "purchase" | "free_coupon" | "admin_grant" | "free_course";
export type DiscountType = "percent" | "fixed";
export type CouponScope = "all" | "selected";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  created_at: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  thumbnail_url: string | null;
  price: number;
  currency: string;
  status: CourseStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  description: string;
  duration_seconds: number | null;
  is_preview: boolean;
  position: number;
  created_at: string;
}

export interface LessonMedia {
  lesson_id: string;
  provider: string;
  video_id: string;
}

export interface Enrollment {
  user_id: string;
  course_id: string;
  source: EnrollmentSource;
  order_id: string | null;
  granted_by: string | null;
  granted_at: string;
  revoked_at: string | null;
}

export interface Order {
  id: string;
  user_id: string | null;
  course_id: string | null;
  course_title: string;
  coupon_id: string | null;
  coupon_code: string | null;
  list_price: number;
  discount: number;
  amount: number;
  currency: string;
  status: OrderStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: DiscountType;
  discount_value: number;
  applies_to: CouponScope;
  max_redemptions: number | null;
  per_user_limit: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  note: string;
  created_at: string;
}

export interface LessonProgress {
  user_id: string;
  lesson_id: string;
  course_id: string;
  completed_at: string | null;
  last_viewed_at: string;
}

/** Result shape for Server Actions used with useActionState. */
export type ActionState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> } | null;
