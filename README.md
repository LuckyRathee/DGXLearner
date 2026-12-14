# DGXLearner

The course platform for **DGXAI**. Learners sign in with a code sent to their email, buy a course (with an optional coupon), watch its video lessons and track their progress. Admins manage courses, lessons, prices, coupons, sales and learner access.

## Features

- **Email-code login:** no passwords; a 6-digit code is emailed by Supabase Auth.
- **Paid courses:** one-time purchase per course through Razorpay (UPI, cards, netbanking). Free preview lessons can be watched before buying.
- **Coupons:** percent or fixed discounts, limited to all courses or selected ones, with usage limits and validity dates.
- **Progress tracking:** learners mark lessons complete, and course progress shows on their home page.
- **Admin panel:** courses and lessons (with drag-to-reorder), coupons, sales with CSV export, and learners with manual grant or revoke of access.

## Tech stack

Next.js 16 (App Router, TypeScript) · Supabase (Postgres, Auth, row-level security) · Tailwind CSS 4 · Razorpay · Resend · Vercel

## Setup

You need Node.js 20 or newer, a Supabase project, and a Razorpay account (test mode is fine to start).

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `supabase/migrations/0001_init.sql`, and run it.
3. **Project Settings → API:** copy the project URL, the publishable key and the secret key into `.env.local`.
4. **Authentication → Sign In / Providers → Email:** keep Email enabled. The "Confirm email" setting can stay on; codes work either way.
5. **Authentication → Emails → Templates:** edit both **Magic Link** and **Confirm signup** so the body shows the code instead of a link, for example:

   ```html
   <h2>Your DGXLearner sign-in code</h2>
   <p>Enter this code to sign in. It expires in 1 hour.</p>
   <p style="font-size:28px;font-weight:600;letter-spacing:6px">{{ .Token }}</p>
   ```

6. **Authentication → Emails → SMTP Settings:** add a custom SMTP sender (for example [Resend](https://resend.com)). Supabase's built-in sender only allows a few emails per hour and is meant for testing.
7. **Authentication → URL Configuration:** set the Site URL to your `NEXT_PUBLIC_SITE_URL`.

### 3. Make yourself an admin

Sign in once through `/login`, then run in the SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

The admin panel is at `/admin`. Nothing in the learner app links to it, so bookmark it. Signed-out visitors are sent to the login page and then back to `/admin`; signed-in non-admins see a 404.

### 4. Razorpay

1. **Account & Settings → API Keys:** generate test keys and put them in `.env.local`.
2. **Webhooks → Add new webhook:**
   - URL: `https://YOUR-DOMAIN/api/webhooks/razorpay`
   - Secret: any long random string; put the same value in `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`

   The webhook makes sure access is granted even if the buyer closes the tab right after paying, and removes access when you refund. To test it locally, expose port 3000 with a tunnel such as `ngrok`.
3. Before going live, complete Razorpay KYC and switch to live keys.

### 5. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Building a course

In `/admin/courses/<course>`, under **Course content**:

- **Modules** group the course (for example one per week). Each module can have an optional **intro video** that plays first.
- **Sub-modules** go inside a module and are one of:
  - **Video**: a YouTube video or a whole playlist. It completes on its own once the learner has actually played 95% of it (or 95% of every video in a playlist). Skipped parts don't count.
  - **Practice quiz**: always open, unlimited attempts. After each attempt the learner sees which answers were right, plus your explanations.
  - **Graded test**: opens once every video before it in the course is watched. 2 attempts per day (resets at midnight India time). Learners see their score but not the answers.
- Quizzes and tests have a **pass mark** and questions that are single choice, multiple choice, or typed answers. Typed answers match any accepted answer you list, ignoring capitals and extra spaces.
- A course is complete when every video is watched and every quiz and test is passed.

Grading, the test lock and the daily limit run in the database (`submit_quiz` in `supabase/migrations/0002_modules_quizzes.sql`), and answer keys are only readable by admins.

## Deploying

Deploy to Vercel, add every variable from `.env.example` in the project settings, set `NEXT_PUBLIC_SITE_URL` to your domain, and point the Razorpay webhook at the deployed URL.

Before launch, fill in the bracketed placeholders on `/terms`, `/privacy`, `/refunds` and `/contact`. Razorpay requires these pages during activation.

## Video protection

Lessons use YouTube embeds. Video IDs are only sent to people who own the course, but anyone who has the link can share it. Upload lessons as **Unlisted**, not Public. If sharing becomes a problem, move to a private video host such as Bunny Stream. See [PLAN.md](PLAN.md) section 6.6.

## Project layout

```
src/app/(site)       learner pages: home, catalog, course, lesson player, checkout, account, legal
src/app/admin        admin panel: overview, courses, coupons, sales, learners
src/app/login        email-code sign-in
src/app/api/webhooks Razorpay webhook
src/lib              Supabase clients, pricing and coupons, Razorpay, data helpers
supabase/migrations  database schema and row-level security
```
