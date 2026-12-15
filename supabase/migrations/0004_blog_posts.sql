-- ─── Blog posts ────────────────────────────────────────────────────────────
-- Written in /admin/blog, shown at /blog. The body is Markdown; raw HTML in it is never rendered.

create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title        text not null check (char_length(title) between 1 and 140),
  excerpt      text not null default '' check (char_length(excerpt) <= 160),   -- cards and meta description
  body         text not null default '' check (char_length(body) <= 60000),
  topic        text not null default '' check (char_length(topic) <= 40),
  author_name  text not null default 'DGXAI team' check (char_length(author_name) between 1 and 80),
  cover_url    text check (cover_url ~ '^https://'),
  cover_alt    text not null default '' check (char_length(cover_alt) <= 200),
  takeaways    text[] not null default '{}',
  faqs         jsonb not null default '[]'::jsonb check (jsonb_typeof(faqs) = 'array'),   -- [{"q": "...", "a": "..."}]
  course_id    uuid references public.courses (id) on delete set null,                     -- course linked at the end
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (status = 'draft' or published_at is not null)
);

create index posts_published_idx on public.posts (published_at desc) where status = 'published';
create index posts_course_idx on public.posts (course_id);

create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- The first publish sets the date; unpublishing and publishing again keeps it.
create or replace function public.set_post_published_at()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'published' and new.published_at is null then new.published_at = now(); end if;
  return new;
end $$;

create trigger posts_published_at before insert or update on public.posts
  for each row execute function public.set_post_published_at();

alter table public.posts enable row level security;

-- Published posts are public. Only admins see drafts or change anything.
create policy posts_select on public.posts for select to anon, authenticated
  using (status = 'published' or public.is_admin());
create policy posts_admin_write on public.posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke all on public.posts from anon, authenticated;
grant select on public.posts to anon;
grant select, insert, update, delete on public.posts to authenticated;
grant all on public.posts to service_role;
