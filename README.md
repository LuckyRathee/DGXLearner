# DGXLearner

The course platform of **DGXai**, live as **DGX Learner** at https://edu.dgxai.in. Learners create an account with email and password (and say what they do: student, working, …), buy a course (with an optional coupon), watch its video lessons and track their progress. Admins manage courses, lessons, prices, coupons, sales and learner access.

## Features

- **Email + password accounts:** a 6-digit code is emailed only to verify a new account and to reset a forgotten password. Sign-up also asks what the learner does (student: college, course, year; working: role, company), editable later on the Account page and shown to admins.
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
2. Open **SQL Editor** and run each file in `supabase/migrations/` in order (`0001`, `0002`, `0003`), or run `npx supabase db push`.
3. **Project Settings → API:** copy the project URL, the publishable key and the secret key into `.env.local`.
4. **Authentication → Sign In / Providers → Email:** keep Email enabled and **Confirm email** on. Set the minimum password length to 8 with letters and digits required (or run `npx supabase config push`, which applies `supabase/config.jsonc`).
5. **Authentication → Emails → SMTP Settings:** add a custom SMTP sender (for example [Resend](https://resend.com)). Supabase's built-in sender only allows about 2 emails an hour and won't let you change the email templates.
6. **Authentication → Emails → Templates:** once SMTP is set, make **Confirm signup** and **Reset password** show the code: use `supabase/templates/verify-email.html` and `supabase/templates/reset-password.html` (they print `{{ .Token }}`), or uncomment the `template` block in `supabase/config.jsonc` and run `npx supabase config push`. Until then the emails carry links, which `/auth/confirm` handles.
7. **Authentication → URL Configuration:** set the Site URL to your `NEXT_PUBLIC_SITE_URL`.

### 3. Make yourself an admin

Create an account through `/signup` (or, for an account made before passwords existed, set one through **Forgot password** on `/login`), then run in the SQL Editor:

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
3. Before going live, complete Razorpay KYC, generate live keys and run `bash deploy/razorpay.sh`. It asks for them, checks them with Razorpay and saves them on the server. Keep test keys in `.env.local` only: on the live site anyone could "pay" with a test card.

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

## Search engines and AI answer engines

- **Names:** the product is "DGX Learner" and the company is "DGXai" (Delta Global Xceleration, https://dgxai.in). Both live in `src/lib/seo.ts`. Course and blog text from the database is shown with the current spelling (`src/lib/brand.ts`), so older rows that say "DGXAI" or "DGXLearner" still read correctly; edit them in the admin when convenient.
- **Structured data:** every public page prints one JSON-LD `@graph` (`pageGraph` in `src/lib/seo.ts`): DGX Learner as the organisation, with DGXai as `parentOrganization`, the website, the page, its breadcrumb and its main entity (Course, BlogPosting, FAQPage...). FAQ answers in the JSON-LD are the same strings the page shows.
- **Sitemap dates:** fixed pages take `<lastmod>` from `src/lib/page-dates.json`. When you change what one of those pages says, set its date to the day you commit.
- **AI crawlers:** `src/app/robots.ts` names and allows them; `/llms.txt` and `/llms-full.txt` are built from the same data as the pages.
- **Checks:** `npm run test:seo` checks the page dates against git (and the brand rules on Node 23.6+). Point it at a running build to check every sitemap URL too: `BASE_URL=http://localhost:3000 npm run test:seo`.

## Video protection

Lessons use YouTube embeds. Video IDs are only sent to people who own the course, but anyone who has the link can share it. Upload lessons as **Unlisted**, not Public. If sharing becomes a problem, move to a private video host such as Bunny Stream. See [PLAN.md](PLAN.md) section 6.6.

## Project layout

```
src/app/(site)       learner pages: home, catalog, course, lesson player, checkout, account, legal
src/app/admin        admin panel: overview, courses, coupons, sales, learners
src/app/login        sign in (email + password) and the shared auth actions
src/app/signup       create account: details, email + password, 6-digit verification
src/app/forgot-password, reset-password   reset by 6-digit code
src/app/welcome      asks existing accounts for their details once
src/app/api/webhooks Razorpay webhook
src/lib              Supabase clients, pricing and coupons, Razorpay, data helpers
supabase/migrations  database schema and row-level security
```
