# DGXLearner

The course platform for **DGXAI**. Learners sign in with a code sent to their email, buy a course (with an optional coupon), watch its video lessons and track their progress. Admins manage courses, lessons, prices, coupons, sales and learner access.

## Features

- **Email-code login:** no passwords; a 6-digit code is emailed by Supabase Auth.
- **Paid courses:** one-time purchase per course through Razorpay (UPI, cards, netbanking). Free preview lessons can be watched before buying.
- **Coupons:** percent or fixed discounts, limited to all courses or selected ones, with usage limits and validity dates.
- **Progress tracking:** learners mark lessons complete, and course progress shows on their home page.
- **Admin panel:** courses and lessons (with drag-to-reorder), coupons, sales, and learners with manual grant or revoke of access.

## Tech stack

Next.js (App Router, TypeScript) · Supabase (Postgres, Auth, row-level security) · Tailwind CSS · Razorpay · Resend · Vercel

## Status

In development. See [PLAN.md](PLAN.md) for the product, data model and design plan.
