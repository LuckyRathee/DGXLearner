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
  profession: "student" | "working" | "self_employed" | "job_seeker" | "other" | null;
  institution: string | null;
  study_program: string | null;
  study_year: string | null;
  organization: string | null;
  job_title: string | null;
  city: string | null;
  details_updated_at: string | null;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  thumbnail_url: string | null;
  /** Area of tech, such as "AI engineering". Empty when not set. */
  subject: string;
  price: number;
  currency: string;
  status: CourseStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export type LessonKind = "video" | "quiz" | "test";
export type QuestionKind = "single" | "multiple" | "text";

export interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string;
  position: number;
  created_at: string;
}

/** A sub-module: a video (or a module's intro video), a practice quiz, or a graded test. */
export interface Lesson {
  id: string;
  course_id: string;
  module_id: string;
  kind: LessonKind;
  is_intro: boolean;
  pass_percent: number;
  title: string;
  description: string;
  duration_seconds: number | null;
  is_preview: boolean;
  position: number;
  created_at: string;
}

export interface QuizOption {
  id: string;
  question_id: string;
  label: string;
  position: number;
}

export interface QuizQuestion {
  id: string;
  lesson_id: string;
  kind: QuestionKind;
  prompt: string;
  points: number;
  position: number;
}

export interface QuizAttempt {
  id: string;
  lesson_id: string;
  kind: "quiz" | "test";
  score: number;
  max_score: number;
  percent: number;
  pass_percent: number;
  passed: boolean;
  created_at: string;
}

/** What submit_quiz() returns. Answer details are only filled in for practice quizzes. */
export interface QuizResult {
  attempt_id: string;
  score: number;
  max_score: number;
  percent: number;
  pass_percent: number;
  passed: boolean;
  attempts_left_today: number | null;
  results: Array<{
    question_id: string;
    correct: boolean;
    correct_option_ids: string[] | null;
    accepted_answers: string[] | null;
    explanation: string | null;
  }>;
}

/** Watched ranges in seconds per YouTube video ID. */
export type WatchState = Record<string, { ranges: Array<[number, number]>; duration: number }>;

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
  watched: WatchState;
}

export type PostStatus = "draft" | "published";

export interface PostFaq {
  q: string;
  a: string;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  /** Shown on cards and used as the meta description. */
  excerpt: string;
  /** Markdown. Rendered by components/post-body.tsx, which ignores raw HTML. */
  body: string;
  topic: string;
  author_name: string;
  cover_url: string | null;
  cover_alt: string;
  takeaways: string[];
  faqs: PostFaq[];
  course_id: string | null;
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Result shape for Server Actions used with useActionState. */
export type ActionState = { ok?: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> } | null;
