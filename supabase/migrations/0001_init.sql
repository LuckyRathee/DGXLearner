-- DGXLearner initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).

create extension if not exists citext;

-- ─── Types ────────────────────────────────────────────────────────────────
create type public.user_role         as enum ('learner', 'admin');
create type public.course_status     as enum ('draft', 'published', 'archived');
create type public.enrollment_source as enum ('purchase', 'free_coupon', 'admin_grant', 'free_course');
create type public.order_status      as enum ('created', 'paid', 'failed', 'refunded');
create type public.discount_type     as enum ('percent', 'fixed');
create type public.coupon_scope      as enum ('all', 'selected');

-- ─── Helpers ──────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ─── Profiles ─────────────────────────────────────────────────────────────
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      citext not null unique,
  full_name  text,
  role       public.user_role not null default 'learner',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ─── Courses and lessons ─────────────────────────────────────────────────
create table public.courses (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null check (char_length(title) between 1 and 140),
  summary       text not null default '' check (char_length(summary) <= 160),
  description   text not null default '',
  thumbnail_url text,
  price         integer not null default 0 check (price >= 0),          -- paise
  currency      text not null default 'INR',
  status        public.course_status not null default 'draft',
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger courses_updated_at before update on public.courses
  for each row execute function public.set_updated_at();

create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 140),
  description      text not null default '',
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  is_preview       boolean not null default false,
  position         integer not null default 0,
  created_at       timestamptz not null default now()
);
create index lessons_course_idx on public.lessons (course_id, position);

-- Video IDs live apart from lessons so only people with access can read them.
create table public.lesson_media (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  provider  text not null default 'youtube' check (provider in ('youtube', 'bunny', 'vimeo', 'mux')),
  video_id  text not null
);

-- ─── Access ───────────────────────────────────────────────────────────────
create table public.enrollments (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  course_id  uuid not null references public.courses (id) on delete cascade,
  source     public.enrollment_source not null,
  order_id   uuid,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, course_id)
);
create index enrollments_course_idx on public.enrollments (course_id);

create or replace function public.has_access(p_course uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.enrollments
    where user_id = auth.uid() and course_id = p_course and revoked_at is null
  );
$$;

create table public.lesson_progress (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  lesson_id      uuid not null references public.lessons (id) on delete cascade,
  course_id      uuid not null references public.courses (id) on delete cascade,
  completed_at   timestamptz,
  last_viewed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_user_course_idx on public.lesson_progress (user_id, course_id);

-- ─── Coupons ──────────────────────────────────────────────────────────────
create table public.coupons (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,32}$'),
  discount_type   public.discount_type not null,
  discount_value  integer not null check (discount_value > 0),           -- percent (1-100) or paise
  applies_to      public.coupon_scope not null default 'all',
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  per_user_limit  integer not null default 1 check (per_user_limit > 0),
  starts_at       timestamptz not null default now(),
  expires_at      timestamptz,
  is_active       boolean not null default true,
  note            text not null default '',
  created_at      timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 100),
  check (expires_at is null or expires_at > starts_at)
);

create table public.coupon_courses (
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  primary key (coupon_id, course_id)
);

-- ─── Orders ───────────────────────────────────────────────────────────────
create table public.orders (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references public.profiles (id) on delete set null,
  course_id           uuid references public.courses (id) on delete set null,
  course_title        text not null,
  coupon_id           uuid references public.coupons (id) on delete set null,
  coupon_code         text,
  list_price          integer not null check (list_price >= 0),
  discount            integer not null default 0 check (discount >= 0),
  amount              integer not null check (amount >= 0),
  currency            text not null default 'INR',
  status              public.order_status not null default 'created',
  razorpay_order_id   text unique,
  razorpay_payment_id text unique,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);
create index orders_user_idx    on public.orders (user_id);
create index orders_course_idx  on public.orders (course_id);
create index orders_coupon_idx  on public.orders (coupon_id) where status = 'paid';
create index orders_created_idx on public.orders (created_at desc);

alter table public.enrollments
  add constraint enrollments_order_fk foreign key (order_id) references public.orders (id) on delete set null;

-- A course somebody paid for can be archived, never deleted.
create or replace function public.block_paid_course_delete()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.orders where course_id = old.id and status in ('paid', 'refunded')) then
    raise exception 'This course has buyers. Archive it instead of deleting it.' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger courses_block_paid_delete before delete on public.courses
  for each row execute function public.block_paid_course_delete();

-- A coupon that was used is kept for the record; pause it instead.
create or replace function public.block_used_coupon_delete()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.orders where coupon_id = old.id and status in ('paid', 'refunded'))
     or exists (select 1 from public.enrollments e join public.orders o on o.id = e.order_id where o.coupon_id = old.id) then
    raise exception 'This coupon has been used. Pause it instead of deleting it.' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger coupons_block_used_delete before delete on public.coupons
  for each row execute function public.block_used_coupon_delete();

-- Redemption counts, computed from paid orders (also counts 100% coupons, which create ₹0 paid orders).
create or replace view public.coupon_usage with (security_invoker = true) as
  select c.id as coupon_id,
         count(o.id) filter (where o.status = 'paid') as used
  from public.coupons c
  left join public.orders o on o.coupon_id = c.id
  group by c.id;

-- ─── Row-level security ──────────────────────────────────────────────────
alter table public.profiles        enable row level security;
alter table public.courses         enable row level security;
alter table public.lessons         enable row level security;
alter table public.lesson_media    enable row level security;
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.coupons         enable row level security;
alter table public.coupon_courses  enable row level security;
alter table public.orders          enable row level security;

-- profiles: read yourself (admins read all); only full_name is self-editable.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- courses: published are public; archived visible to people with access; admins see all.
create policy courses_select on public.courses for select to anon, authenticated
  using (status = 'published' or public.is_admin() or (status = 'archived' and public.has_access(id)));
create policy courses_admin_write on public.courses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- lessons: titles are visible wherever the course is.
create policy lessons_select on public.lessons for select to anon, authenticated
  using (exists (
    select 1 from public.courses c where c.id = course_id
      and (c.status = 'published' or public.is_admin() or (c.status = 'archived' and public.has_access(c.id)))
  ));
create policy lessons_admin_write on public.lessons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- lesson_media: only owners, admins, or signed-in users on a preview lesson of a published course.
create policy lesson_media_select on public.lesson_media for select to authenticated
  using (exists (
    select 1 from public.lessons l join public.courses c on c.id = l.course_id
    where l.id = lesson_id
      and (public.has_access(c.id) or (l.is_preview and c.status = 'published'))
  ));
create policy lesson_media_admin_write on public.lesson_media for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- enrollments: read your own; admins manage all; anyone may self-enroll in a free published course.
create policy enrollments_select on public.enrollments for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy enrollments_free_self on public.enrollments for insert to authenticated
  with check (
    user_id = auth.uid() and source = 'free_course' and order_id is null and granted_by is null and revoked_at is null
    and exists (select 1 from public.courses c where c.id = course_id and c.price = 0 and c.status = 'published')
  );
create policy enrollments_admin_write on public.enrollments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- lesson_progress: your own rows, only for courses you can watch.
create policy progress_select on public.lesson_progress for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid() and public.has_access(lesson_progress.course_id)
              and exists (select 1 from public.lessons l
                          where l.id = lesson_progress.lesson_id and l.course_id = lesson_progress.course_id));
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.has_access(lesson_progress.course_id)
              and exists (select 1 from public.lessons l
                          where l.id = lesson_progress.lesson_id and l.course_id = lesson_progress.course_id));
create policy progress_delete on public.lesson_progress for delete to authenticated
  using (user_id = auth.uid());

-- coupons: admins only. Checkout validates codes on the server with the service role.
create policy coupons_admin on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy coupon_courses_admin on public.coupon_courses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders: read your own; admins read all. Only the server (service role) writes orders.
create policy orders_select on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
