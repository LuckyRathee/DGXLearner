-- ─── Course subject ────────────────────────────────────────────────────────
-- The area of tech a course belongs to, such as "AI engineering" or "Web development".
-- Set in /admin/courses; learners can browse by it once there is more than one.

alter table public.courses
  add column subject text not null default '' check (char_length(subject) <= 40);

update public.courses set subject = 'AI engineering'
  where slug in ('ai-engineer-roadmap-6-weeks', 'ai-engineer-6-weeks-gen-z');
