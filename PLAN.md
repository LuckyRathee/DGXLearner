# DGXLearner: product, technical and design plan

**Brand:** DGXAI · **Product:** DGXLearner · **Status:** plan for review, nothing built yet
**One-line pitch:** A quiet, focused, paid course platform. DGXAI publishes video courses, and learners sign in with an emailed code, buy a course (optionally with a coupon), watch the lessons and track their progress.

---

## 1. Scope

### MVP (what we build first)
| Area | Included |
|---|---|
| Auth | Email, then a 6-digit code (no passwords), then sign out. One login screen serves both roles. |
| Learner | Home with progress, course catalog with prices, course page with **Buy**, checkout with **coupon code**, lesson player (only for courses you own), "Mark as complete" (and undo), account page with name, purchases and sign-out |
| Admin | Course list, create, edit, **set price**, publish/unpublish, archive, delete. Lessons: add by pasting a video URL, edit, reorder by drag, mark as free preview, delete. Learner list with per-course progress, **grant or revoke access manually**. **Coupons:** create, edit, pause, delete, see usage. **Sales:** list of orders and revenue. |
| Payments | One-time purchase per course through **Razorpay** (UPI, cards, netbanking, wallets). Server-side price and coupon calculation, webhook-confirmed access. |
| Platform | Responsive (mobile through desktop), accessible (keyboard, contrast, focus states), empty, loading and error states everywhere, 404 page |

### Later (deliberately left out to stay minimal)
Sections inside courses · certificates · quizzes · comments · subscriptions or bundles · GST tax invoices (unless you need them at launch) · automatic completion from watch time (YouTube player API) · dark mode · email notifications · analytics charts · bulk import.

---

## 2. Roles and access

| Role | Can do |
|---|---|
| **Learner** (default for every new account) | Browse published courses and prices, watch free preview lessons, buy courses, watch every lesson of courses they own, mark their own lessons complete or incomplete, edit their own name |
| **Admin** | Everything a learner can do, with access to every course without paying, plus manage courses, prices, lessons, coupons and access, and view all learners, progress and sales |

- The role lives in `profiles.role`. **No user can change their own role.** That column is excluded from the learner's update policy and only changed by SQL or by another admin.
- The **first admin** is set once with SQL in the Supabase dashboard after you sign up: `update profiles set role = 'admin' where email = '…'`.
- **Enforcement is in the database (row-level security)**, not just in the UI. Hiding the admin link is cosmetic. RLS is what stops a learner from editing a course even through the API directly.
- Admin pages also check the role on the server before rendering, and send non-admins to their home page.

---

## 3. Auth flow (email code via Supabase)

```
/login ──enter email──▶ Supabase sends a 6-digit code ──▶ /login (code step)
       ──enter code──▶ session cookie set ──▶ admin → /admin, learner → /home
```

- Uses `supabase.auth.signInWithOtp({ email })`, then `verifyOtp({ email, token, type: 'email' })`.
- **Setup gotcha 1: the template.** By default Supabase emails a *magic link*. To send a **code** we edit the email templates to show `{{ .Token }}`. Both templates need it: **Magic Link** and **Confirm signup**, because first-time users get the signup one. We'll brand both as DGXAI.
- **Setup gotcha 2: email volume.** The built-in Supabase mailer is capped at about **2 emails per hour**, which only suits testing. For real use we connect a custom SMTP provider. **Resend** is recommended: simple, with a free tier. With custom SMTP the cap rises to about 30 per hour by default and can be raised further in Auth → Rate Limits.
- **Rate limit and UX:** there's a 60-second wait before a new code can be requested. The UI shows a countdown on "Resend code".
- Sessions are held in HTTP-only cookies (via `@supabase/ssr`), and middleware refreshes them.
- **Signup mode (default: open).** Anyone with an email can create a learner account. An alternative is **invite-only**, where only emails an admin adds can sign in. See the open questions.

---

## 4. Data model (Supabase Postgres)

```
profiles          id (= auth.users.id) · email · full_name · role ('learner'|'admin') · created_at
courses           id · slug (unique) · title · summary · description · thumbnail_url (nullable)
                  price (integer, in paise; 0 = free) · currency ('INR')
                  status ('draft'|'published'|'archived') · position · created_at · updated_at
lessons           id · course_id → courses (on delete cascade) · title · description
                  duration_seconds (nullable) · is_preview (bool) · position · created_at
lesson_media      lesson_id → lessons (PK, on delete cascade) · provider ('youtube'|…) · video_id
                  ↳ separate table so the video ID is only readable by people with access
lesson_progress   user_id → profiles · lesson_id → lessons (on delete cascade) · course_id
                  completed_at · last_viewed_at      PK (user_id, lesson_id)

enrollments       user_id · course_id · source ('purchase'|'free_coupon'|'admin_grant'|'free_course')
                  order_id (nullable) · granted_by (nullable) · granted_at · revoked_at (nullable)
                  PK (user_id, course_id)          ← the single answer to "can this person watch this?"
orders            id · user_id · course_id (on delete set null) · course_title · coupon_id (nullable) · coupon_code
                  list_price · discount · amount (what was charged) · currency
                  status ('created'|'paid'|'failed'|'refunded')
                  razorpay_order_id · razorpay_payment_id · created_at · paid_at
coupons           id · code (unique, stored uppercase) · discount_type ('percent'|'fixed')
                  discount_value · applies_to ('all'|'selected') · max_redemptions (nullable = unlimited)
                  per_user_limit (default 1) · starts_at · expires_at (nullable) · is_active
                  note (internal, e.g. "Diwali launch") · created_at
coupon_courses    coupon_id → coupons · course_id → courses   (only when applies_to = 'selected')
```

- **Money is stored as whole paise** (₹1,499 = `149900`) so there are no rounding errors.
- **Coupon usage** = count of `paid` orders with that coupon. It is computed, never typed in.
- **Orders are never deleted**, even if a course is deleted, so sales records stay intact. They keep the course title and coupon code as text for that reason.

- A **profile row is created automatically** by a database trigger when a user signs up for the first time.
- **Course progress = completed lessons ÷ current lessons in the course.** It is calculated in a database view (`course_progress`), never stored, so it can't drift out of sync.
- **"Continue learning"** uses the most recent `last_viewed_at`, which is written whenever a learner opens a lesson.
- **Thumbnails:** if an admin doesn't upload one, we use the first lesson's YouTube thumbnail (`img.youtube.com/vi/<id>/hqdefault.jpg`). There is no file storage in the MVP.

### What happens on delete
| Action | Effect |
|---|---|
| **Archive course** (the recommended action) | Removed from the catalog and no longer for sale. Lessons, progress and buyers' access are kept, and it can be restored. |
| **Delete course** (permanent) | Removes the course, its lessons and all learners' progress for it. You must type the course title to confirm. **Blocked once anyone has paid for it.** People who bought it keep their right to it, so a paid course can only be archived: hidden from the catalog but still watchable by its buyers. |
| **Archive a paid course** | Disappears from the catalog and can't be bought, but existing buyers still see it on their home page and can watch it. |
| **Delete lesson** | Removes that lesson and its progress rows. Course percentages recalculate. |
| **Add a lesson to a course someone finished** | Their progress drops from 100% to, for example, 90%. This is expected and honest. The course page shows "1 new lesson". |

---

## 5. Progress tracking

- The learner watches the embedded video and clicks **"Mark as complete"**. That is the source of truth, as you asked.
- The button toggles: a completed lesson shows "Completed ✓ · Undo".
- After marking a lesson complete, the primary action becomes **"Next lesson →"**.
- **Lesson list:** each row shows ○ not started, ◐ opened, or ● completed.
- **Course card:** a thin progress bar plus `7 / 12 lessons · 58%`.
- **Home:** overall stats (courses in progress, lessons completed) and one "Continue" block.
- *Later:* detect when the video ends via the YouTube IFrame API and *suggest* marking it complete. We would never auto-mark.

---

## 6. Paid access, checkout and coupons

### 6.1 Who can watch what
| Person | Course page and lesson titles | Free preview lessons | All other lessons |
|---|---|---|---|
| Visitor, not signed in | ✓ | Sign in first | Locked |
| Signed in, hasn't bought it | ✓ | ✓ | Locked, "Buy course" |
| Has an **enrollment** (bought it, used a 100% coupon, or was granted access) | ✓ | ✓ | ✓ |
| Admin | ✓ | ✓ | ✓ |

- **Access is one rule in the database:** a row in `enrollments` with no `revoked_at`. Row-level security on `lesson_media` and `lesson_progress` checks that rule, so the video ID never even reaches someone who hasn't paid, including through the API.
- **Free courses** (price 0) show "Enroll for free", which creates the enrollment at once with no checkout.

### 6.2 Purchase flow (Razorpay)
```
Course page ──Buy course──▶ /checkout/[slug]
  enter coupon (optional) ──Apply──▶ server validates, shows new total
  ──Pay ₹X──▶ server creates order (price + coupon computed on the SERVER) ──▶ Razorpay checkout popup
  ──paid──▶ payment signature verified on server ──▶ enrollment created ──▶ /courses/[slug]?welcome
                     └─ Razorpay webhook (payment.captured) also confirms it: covers closed tabs and slow networks
```
- **The browser is never trusted with the price.** The server works out list price minus coupon, creates the Razorpay order for exactly that amount, and only grants access after the payment signature and webhook check out.
- **Idempotent:** if both the popup callback and the webhook arrive, the second one finds the order already paid and does nothing.
- **100% coupons skip payment:** if the total becomes ₹0, the button reads "Get access" and the enrollment is created directly (`source = 'free_coupon'`).
- **Failed or abandoned payments** leave the order as `created` or `failed`, so nothing is granted. The learner can simply try again.
- **Refunds** are issued from the Razorpay dashboard. The `refund.processed` webhook marks the order `refunded` and revokes access.
- **Receipt:** a "Payment received" email via Resend, plus a receipt line under Account → Purchases.
- **Why Razorpay:** it is built for India (UPI, cards, netbanking, wallets in INR) with a simple checkout popup. If most buyers are outside India, use Stripe instead; the order and enrollment design stays the same.
- **Activation requirement:** Razorpay reviews the website before turning on live payments and typically looks for **Terms, Privacy, Refund/Cancellation and Contact** pages plus visible pricing. These pages are in the screen list below. Confirm their current checklist when we apply.

### 6.3 Coupons (managed by admin)
| Setting | Options | Example |
|---|---|---|
| Code | Letters and numbers, case-insensitive, unique | `LAUNCH30` |
| Discount | Percent (1–100%) or fixed amount (₹) | 30% off, or ₹500 off |
| Applies to | All courses, or selected courses | Only "Foundations of Applied AI" |
| Total uses | Unlimited or a number | First 100 buyers |
| Per person | Default once | 1 |
| Valid | Start date, optional end date | 1–15 Jan |
| Status | Active / Paused | Pause without deleting |
| Internal note | Free text, admins only | "Webinar attendees, Jan" |

Rules the checkout enforces, each with a plain error message:
- "This code isn't valid." (unknown, paused, or not started)
- "This code expired on 15 Jan."
- "This code has been fully used."
- "You've already used this code."
- "This code doesn't apply to this course."
- A fixed discount never takes the price below ₹0, and a code is checked **again** when the order is created, not just when "Apply" is clicked.

Admins can **pause** a coupon at any time. **Delete** is only allowed if it was never used; used coupons are kept so past orders still show which code was applied.

### 6.4 Admin controls for access
- **Grant access** to a learner for any course without payment, for example for a team member or a sponsored student (`source = 'admin_grant'`, records which admin did it).
- **Revoke access**, for example after a chargeback. Progress is kept in case access is restored.

### 6.5 Video links
- Lessons store a **video ID**. For YouTube the admin can paste any URL form (`youtube.com/watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`) and we extract and validate it, then show a live preview before saving.
- The embed uses `youtube-nocookie.com` (privacy-enhanced mode).

### 6.6 ⚠ Video protection matters now that courses are paid
**YouTube cannot stop a paying learner from copying the video link and sharing it.** An *unlisted* YouTube video plays for anyone with the link, and *private* YouTube videos won't embed at all. Our database keeps the video ID away from people who haven't paid, but once a buyer has it, it can be passed around freely.

| Option | Protection | Effort and cost |
|---|---|---|
| **YouTube, unlisted** (MVP default) | Low: link can be shared | Free. Fine to launch and validate demand. |
| **Vimeo (a paid plan)** with domain-level privacy | Medium: plays only when embedded on your domain | Paid Vimeo plan; drop-in swap |
| **Bunny Stream** or **Mux** with signed, expiring URLs | High: each play link expires within minutes and works only for a signed-in buyer | Low monthly cost, usage-based; small extra server code |

Recommendation: **launch on unlisted YouTube** to keep it simple, and **move to Bunny Stream** once real sales start. `lesson_media.provider` already allows that switch without touching anything else.

---

## 7. Screens

### Public
| Route | Purpose | States |
|---|---|---|
| `/login` | Step 1: email. Step 2: 6-digit code (paste-friendly, auto-submits on the 6th digit). Returns you to the course you were buying. | Sending… · wrong or expired code · resend countdown · rate-limited message |
| `/courses`, `/courses/[slug]` | Public catalog and course pages with price, lesson list (titles only) and free previews, so they can be shared and found on Google | none |
| `/terms`, `/privacy`, `/refunds`, `/contact` | Plain legal and contact pages that Razorpay requires before going live | none |

### Learner
| Route | Purpose | Empty / edge states |
|---|---|---|
| `/home` | Greeting, a "Continue where you left off" block, **your courses** (owned) with progress, then **Explore** (not owned, with prices) | Owns nothing yet: "Pick your first course" with the catalog below. No courses published: a calm notice. |
| `/courses` | Catalog: owned courses show progress, others show price | None published yet |
| `/courses/[slug]` | **Not owned:** description, what's inside, lesson list with lock icons and "Free preview" tags, price and **Buy course**. **Owned:** lesson list with status, Start/Continue, progress. | Course has no lessons: "Lessons coming soon" |
| `/checkout/[slug]` | Order summary (cover, title, lesson count), **coupon field**, price breakdown (price, discount, total), **Pay ₹X** button that opens Razorpay | Invalid or expired coupon messages · payment failed, "Try again" · ₹0 total turns the button into "Get access" |
| `/courses/[slug]?welcome` | After paying: a short "You're in" banner on the course page, with Start lesson 1 | Payment still confirming: "Confirming your payment…" with automatic refresh |
| `/courses/[slug]/[lessonId]` | Player, title, description, Mark complete, previous/next, and the lesson list in a side rail (a drawer on mobile) | Not owned and not a preview: redirected to the course page · video fails to load: message plus "Watch on YouTube" link |
| `/account` | Name, email (read-only), **Purchases** (course, date, amount, coupon, receipt), sign out | No purchases yet |

### Admin (`/admin/*`, admin role only)
| Route | Purpose | States |
|---|---|---|
| `/admin` | Overview: **revenue this month**, sales this month, learners, published courses, recent orders | Zero data: a "Create your first course" prompt |
| `/admin/courses` | Table: title · status · **price** · lessons · **buyers** · last updated · actions. Filter by status. | Empty state with a create button |
| `/admin/courses/new` | Title, summary, description, **price**, optional thumbnail URL. Saves as draft, then goes to the editor. | Validation errors inline |
| `/admin/courses/[id]` | Details form (including **price**) on top, then a lessons list (drag to reorder, **"Free preview" toggle per lesson**) and "+ Add lesson" (paste URL → preview → title → save). Publish toggle. Archive and Delete in a "Danger zone" (Delete disabled with a reason once the course has buyers). | Invalid URL · duplicate video warning · unsaved-changes guard |
| `/admin/coupons` | Table: code · discount · applies to · used / limit · valid until · status · actions. Filter Active / Paused / Expired. | Empty: "Create your first coupon" |
| `/admin/coupons/new`, `/admin/coupons/[id]` | Form with every setting from 6.3, a **live preview** ("₹1,499 → ₹1,049 on Foundations of Applied AI"), and a list of orders that used it | Code already exists · end date before start · percent over 100 |
| `/admin/sales` | Orders table: date · learner · course · coupon · amount · status, with filters, totals for the selected range and CSV export | No sales yet |
| `/admin/learners` | Table: name · email · joined · courses owned · lessons completed. Click a row for a detail page: owned courses with progress, purchases, **Grant access** and **Revoke access**. | No learners yet |

Plus: a branded 404, a generic error page, and a loading skeleton for every data screen.

---

## 8. Tech stack (one recommendation)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Server-rendered pages with server-side role checks, and the first-class Supabase SSR integration |
| Data and auth | **Supabase** (Postgres, Auth email OTP, RLS) | What you asked for, and it covers the database, auth and security policies in one place |
| Email | **Resend** as Supabase custom SMTP, also for receipts | Gets past the roughly 2-per-hour default cap and lets us send branded code and receipt emails |
| Payments | **Razorpay** (Orders API, Checkout, webhooks) | INR with UPI, cards and netbanking. A test mode lets us build the whole flow before going live. |
| UI | **Tailwind CSS** + **shadcn/ui primitives, re-themed** | Accessible building blocks (dialogs, menus, tables), restyled to our own tokens so it doesn't look stock |
| Drag reorder | **dnd-kit** | Accessible, keyboard-reorderable lists |
| Validation | **zod** | One schema shared by forms and server actions |
| Hosting | **Vercel** | Zero-config for Next.js, with preview links on every change |

Mutations go through **Next.js Server Actions**, which check the role and then call Supabase. RLS is still the final guard. Payment work (creating Razorpay orders, verifying signatures, the webhook at `/api/webhooks/razorpay`) runs only on the server, with secret keys that never reach the browser. Granting access uses a server-only database role, so no learner can write an enrollment themselves.

---

## 9. Design direction: "quiet, precise, editorial"

The goal is a product that feels **made by a team with taste**, not assembled from defaults. Every rule below is a concrete decision.

### 9.1 Principles
1. **Content first.** The video and the lesson list *are* the interface. The chrome recedes.
2. **One primary action per screen.** Everything else is secondary or tertiary.
3. **Structure through type and spacing, not decoration.** Hierarchy comes from size, weight and whitespace, not colored boxes.
4. **Numbers are honest and exact.** Show `7 / 12 lessons`, never a vague ring.

### 9.2 Typography
- **IBM Plex Sans** for the UI and **IBM Plex Mono** for metadata: lesson numbers, durations, percentages and status labels. It reads technical and credible, suits an AI brand, and isn't the default everyone ships (Inter or Geist).
- The scale has exactly six steps:

| Token | Size / line height | Use |
|---|---|---|
| `display` | 32 / 40, semibold, −1% tracking | Page titles (one per page) |
| `title` | 22 / 30, semibold | Section headings, course titles on detail pages |
| `heading` | 17 / 24, medium | Card titles, lesson titles |
| `body` | 15 / 24, regular | Paragraphs, form text |
| `small` | 13 / 20, regular | Secondary text, table cells |
| `mono-label` | 12 / 16, Plex Mono, uppercase, +4% tracking | `LESSON 04 · 12:30`, `DRAFT`, `58%` |

- Numbers use `tabular-nums`, so progress figures don't jitter.
- Body text is capped at about 68 characters per line.

### 9.3 Color: "Signal orange" (chosen)
Warm graphite neutrals and **one** bold orange accent. It feels hands-on and confident, and it stands apart from the blue most course and SaaS products use.

| Token | Value | Use |
|---|---|---|
| `paper` | `#F7F6F3` | App background (warm off-white) |
| `surface` | `#FFFFFF` | Cards, tables, inputs |
| `ink` | `#161616` | Primary text and primary buttons |
| `ink-muted` | `#5E5B55` | Secondary text |
| `line` | `#E4E1DA` | 1px borders and dividers |
| `track` | `#EAE7E0` | Empty part of progress bars |
| `accent` | `#D9480F` | Progress fill, the "current lesson" marker, focus ring, cover accent rule. **Shapes only, never small text.** |
| `accent-text` | `#B93D0B` | When the accent must be text (links, "58%", price highlights). Darker so it passes WCAG AA on white. |
| `success` | `#2F7D4F` | The "Completed" state only |
| `danger` | `#A61B29` | Destructive actions only. A deep crimson, kept clearly darker than the orange so "delete" never looks like "progress". Always paired with a text label. |
| `theater` | `#141414` | Behind the video player and on course covers |

- Primary buttons stay **ink black**, not orange. Orange is rare, so it always means "progress / you are here".
- **Why two oranges:** `#D9480F` on white is about 4.3:1, which is fine for bars and dots but just under the 4.5:1 that small text needs. `#B93D0B` is about 5.6:1.
- All text meets WCAG AA contrast.

### 9.4 Space, shape, depth
- **Spacing scale (4px base):** 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96. Nothing in between.
- **Radius:** 6px for controls, 8px for cards, and full rounding only for avatars and status dots. No 16–24px "bubbly" corners.
- **Depth:** 1px `line` borders. Shadows are used **only** on floating layers (menus, dialogs, toasts) and are subtle.
- **Icons:** Lucide at 1.5px stroke, 16 or 20px, always paired with a text label in navigation.
- **Motion:** 150–200ms ease-out, used only for state changes (a progress bar filling, the drawer opening). Respects `prefers-reduced-motion`.

### 9.5 What we explicitly avoid (the "vibe-coded" tells)
- ✗ Purple or blue gradients, gradient text, mesh or blob backgrounds
- ✗ Glassmorphism, frosted cards, glowing borders
- ✗ Emoji used as icons or bullet points
- ✗ Everything centered. We left-align content on a clear grid.
- ✗ Huge marketing heroes inside an app ("Unlock your potential 🚀")
- ✗ Untouched shadcn defaults: default slate palette, default radius, identical cards everywhere
- ✗ Progress rings, confetti, gamified badges
- ✗ Drop shadows on every card, and more than one accent color
- ✗ Filler microcopy. We write plainly: "Mark as complete", "3 lessons left".

### 9.6 Layout and screen wireframes

**App shell (learner):** a top bar with the DGXAI wordmark, then *Home · Courses*, then an avatar menu on the right. Content sits in a 1120px max-width column. There is no sidebar for learners, which keeps it light.

**Learner home**
```
┌──────────────────────────────────────────────────────────────────────┐
│ DGXAI Learner        Home   Courses                          (AS) ▾ │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Good evening, Aarav                                                 │  display
│  2 courses in progress · 14 lessons completed                        │  small, muted
│                                                                      │
│  ┌─ CONTINUE ───────────────────────────────────────────────────┐   │
│  │ [ thumbnail 16:9 ]   Foundations of Applied AI               │   │
│  │                      LESSON 05 · Prompt structure · 12:30    │   │  mono-label
│  │                      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━    │   │  2px accent bar
│  │                      4 / 10 lessons · 40%     [ Resume  → ]  │   │  ink button
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  Your courses                                                        │  title
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐                 │
│  │ [thumb]      │ │ [thumb]      │ │ [thumb]      │                 │
│  │ Course title │ │ Course title │ │ Course title │                 │
│  │ ━━━━━━━━──── │ │ ━━━━──────── │ │ ✓ COMPLETED  │                 │
│  │ 7/12 · 58%   │ │ 2/9 · 22%    │ │ 8/8          │                 │
│  └──────────────┘ └──────────────┘ └──────────────┘                 │
│                                                                      │
│  More from DGXAI                                       View all →    │
│  ─ Course title ......................... 6 lessons · 1h 20m        │  simple list rows
│  ─ Course title ......................... 9 lessons · 2h 05m        │
└──────────────────────────────────────────────────────────────────────┘
```

**Lesson player**
```
┌──────────────────────────────────────────────────────────────────────┐
│ ← Foundations of Applied AI                              4/10 · 40% │
├────────────────────────────────────────────────┬─────────────────────┤
│ ████████████ theater band ████████████████████ │ LESSONS             │
│ ██  ┌──────────────────────────────────────┐ ██ │ ● 01 Intro    04:10 │
│ ██  │          YouTube embed 16:9          │ ██ │ ● 02 Setup    08:45 │
│ ██  └──────────────────────────────────────┘ ██ │ ● 03 Tokens   11:02 │
│ ████████████████████████████████████████████████│ ● 04 Context  09:30 │
│                                                │ ▸ 05 Prompt…  12:30 │ ← accent marker
│ LESSON 05 · 12:30                              │ ○ 06 Eval     10:15 │
│ Prompt structure                               │ ○ 07 …              │
│                                                │                     │
│ Lesson description text, max 68ch…             │                     │
│                                                │                     │
│ [ ✓ Mark as complete ]   ← Previous   Next →   │                     │
└────────────────────────────────────────────────┴─────────────────────┘
  Mobile: the rail collapses into a "Lessons (10)" button that opens a bottom drawer.
```

**Admin shell:** a left sidebar (240px) with *Overview · Courses · Learners*, a "View as learner" link and an account menu at the bottom. Admin screens are **denser**: tables, 13px rows, keyboard-friendly.

**Admin course list**
```
┌──────────────┬───────────────────────────────────────────────────────┐
│ DGXAI Admin  │ Courses                              [ + New course ] │
│              │ All (6)   Published (4)   Draft (1)   Archived (1)     │
│ ▸ Overview   ├───────────────────────────────────────────────────────┤
│ ▸ Courses    │ TITLE                  STATUS     LESSONS  STARTED  ⋯ │
│ ▸ Learners   │ Foundations of AI      PUBLISHED  10       38       ⋯ │
│              │ Prompt Engineering     PUBLISHED  12       21       ⋯ │
│              │ Agents in Practice     DRAFT      3        —        ⋯ │
│              │ …                                                     │
│ ──────────── │                                                       │
│ View as      │                                                       │
│ learner ↗    │                                     ⋯ = Edit/Archive/ │
│ (AS) Aarav   │                                         Delete        │
└──────────────┴───────────────────────────────────────────────────────┘
```

**Admin course editor:** two columns on desktop. Left: course details form. Right: a sticky "Status" card with a Draft/Published toggle and Save. Below sits the **Lessons** list (drag handle ⠿, number, title, duration, edit, delete) and "+ Add lesson". Adding a lesson opens an inline panel: paste URL, a live preview appears, fill in the title (the description is optional), then Save. A **Danger zone** sits at the very bottom, separated by a rule.

**Login**
```
            DGXAI Learner                         (wordmark, left-aligned in a 400px column)

            Sign in                               display
            We'll email you a 6-digit code.       muted

            Email
            [ you@company.com            ]
            [        Send code           ]        ink button, full width

  ── step 2 ──
            Check your email
            Code sent to you@company.com · Change
            [ 4 ][ 8 ][ 2 ][ _ ][ _ ][ _ ]         mono, auto-advance, paste fills all
            Resend code in 0:42
```

**Checkout**
```
┌──────────────────────────────────────────────────────────────────────┐
│ DGXAI Learner                                                  (AS) │
├──────────────────────────────────────────────────────────────────────┤
│  ← Back to course                                                    │
│                                                                      │
│  Checkout                                       ┌─ ORDER ──────────┐ │
│                                                 │ [cover] Found-   │ │
│  ┌──────────────────────────────────────────┐   │ ations of        │ │
│  │ [ cover 16:9 ]  Foundations of Applied AI│   │ Applied AI       │ │
│  │                 10 lessons · 1h 38m      │   │                  │ │
│  │                 Lifetime access          │   │ Price   ₹1,499   │ │
│  └──────────────────────────────────────────┘   │ LAUNCH30  −₹450  │ │  accent-text
│                                                 │ ──────────────── │ │
│  Coupon code                                    │ Total   ₹1,049   │ │  display, mono digits
│  [ LAUNCH30          ] [ Apply ]                │                  │ │
│  ✓ LAUNCH30 applied: 30% off · Remove           │ [  Pay ₹1,049  ] │ │  ink button
│                                                 │ UPI · Cards ·    │ │
│                                                 │ Netbanking       │ │  small, muted
│                                                 │ Secured by       │ │
│                                                 │ Razorpay         │ │
│                                                 └──────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
  Mobile: the order card moves under the coupon field and the pay button sticks to the bottom.
```

**Locked course page (not owned):** the same layout as the owned course page, but the right column holds the price (`₹1,499` in Plex Mono), **Buy course** and "Have a coupon? Apply it at checkout". Locked lessons show a small lock icon. Preview lessons show a `FREE PREVIEW` mono label and open normally.

### 9.7 Component inventory (built once, used everywhere)
Button (primary ink / secondary outline / ghost / danger) · Input · Textarea · OTP input · Select · Switch · ProgressBar (2px and 4px) · StatusDot · Badge (mono label) · CourseCard (owned: progress / not owned: price) · LessonRow (with lock and preview states) · Price · CouponField · PriceBreakdown · DataTable · Dialog (with type-to-confirm variant) · Drawer · Toast · EmptyState · Skeleton · AvatarMenu.

---

## 10. Build phases

| Phase | Deliverable | Done when |
|---|---|---|
| **0. Setup** | Supabase project, schema, RLS policies, profile trigger, Resend SMTP, branded code email | You receive a DGXAI-branded 6-digit code email |
| **1. Foundation** | Next.js app, design tokens, fonts, component primitives, login flow, role-based redirect, both app shells | You can sign in, set yourself as admin, and see the empty admin area |
| **2. Admin courses** | Course CRUD, lessons with URL paste, preview, drag reorder, publish, archive, delete | You can build and publish a full course |
| **3. Learner experience** | Catalog, course page (locked and owned states), free previews, player, mark complete, next and previous | A learner with access can finish a course; one without can only see previews |
| **4. Payments and coupons** | Razorpay test mode, checkout, server-side pricing, signature check, webhook, enrollments, receipts, admin coupons, grant/revoke access, sales page | A test purchase with a coupon unlocks the course, and shows up in Sales with the right amount |
| **5. Progress views** | Learner home with continue and progress, admin overview with revenue, learners detail | Numbers on both sides agree |
| **6. Polish and launch** | Legal pages, all empty, loading and error states, mobile pass, accessibility pass, 404, Vercel deploy, custom domain, **Razorpay live keys after their site review** | Live at your domain, taking real payments |

---

## 11. Open questions (defaults are used unless you say otherwise)

1. **Signup:** open to anyone with an email (**default**), or invite-only?
2. **Admins:** just you (**default**), or several, with admins able to promote others?
3. **Brand assets:** do you have a DGXAI logo or fonts? The colours are now Signal orange (decided).
4. **Domain:** where will it live (for example `learn.dgxai.com`)? This affects email sender setup in Resend and Razorpay's site review.
5. **Payment provider:** Razorpay in INR (**default**), or Stripe if most buyers are outside India?
6. **Razorpay account:** Razorpay asks for business KYC (PAN, bank account, business details) before live payments are switched on. Whose name and entity will the account be in? Test mode works without this, so it doesn't block building.
7. **GST:** are you GST-registered, and do buyers need GST tax invoices? If yes, we add invoice numbering and GSTIN fields. Default: a simple receipt only.
8. **Access length:** lifetime access per purchase (**default**), or time-limited (for example 12 months)?
9. **Video hosting:** start on unlisted YouTube (**default**) and move to Bunny Stream later, or start protected from day one? See 6.6.
10. **Refund policy:** for example "full refund within 7 days if under 20% watched". Needed for the refunds page.

---

### Sources
- [Supabase: Passwordless email sign-in](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Supabase: Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Supabase: Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
