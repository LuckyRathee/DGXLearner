-- ─── Learner details collected at sign-up ───────────────────────────────────
-- What someone does (student, working, …) and where. All optional in the database so
-- existing accounts keep working; the app asks for them at sign-up and on first sign-in.

alter table public.profiles
  add column profession    text check (profession in ('student', 'working', 'self_employed', 'job_seeker', 'other')),
  add column institution   text check (char_length(institution)   <= 120),
  add column study_program text check (char_length(study_program) <= 120),
  add column study_year    text check (char_length(study_year)    <= 40),
  add column organization  text check (char_length(organization)  <= 120),
  add column job_title     text check (char_length(job_title)     <= 120),
  add column city          text check (char_length(city)          <= 80),
  add column details_updated_at timestamptz;

-- Learners may edit their own details (role stays admin-only).
grant update (profession, institution, study_program, study_year, organization, job_title, city, details_updated_at)
  on public.profiles to authenticated;

-- A clean, length-capped text value from sign-up metadata, or null. Never raises.
create or replace function public.meta_text(meta jsonb, key text, max_len int)
returns text language sql immutable set search_path = public as $$
  select nullif(left(btrim(regexp_replace(coalesce(meta ->> key, ''), '\s+', ' ', 'g')), max_len), '')
$$;

-- New accounts: copy the name and details given at sign-up. Sign-up metadata is user-controlled,
-- so only these named fields are read, each trimmed and capped; role is never taken from it.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  p text := public.meta_text(m, 'profession', 20);
begin
  if p not in ('student', 'working', 'self_employed', 'job_seeker', 'other') then p := null; end if;

  insert into public.profiles (id, email, full_name, profession, institution, study_program, study_year,
                               organization, job_title, city, details_updated_at)
  values (
    new.id, new.email,
    public.meta_text(m, 'full_name', 80),
    p,
    case when p = 'student' then public.meta_text(m, 'institution', 120) end,
    case when p = 'student' then public.meta_text(m, 'study_program', 120) end,
    case when p = 'student' then public.meta_text(m, 'study_year', 40) end,
    case when p in ('working', 'self_employed') then public.meta_text(m, 'organization', 120) end,
    case when p in ('working', 'self_employed') then public.meta_text(m, 'job_title', 120) end,
    public.meta_text(m, 'city', 80),
    case when p is not null then now() end
  )
  on conflict (id) do nothing;
  return new;
end $$;
