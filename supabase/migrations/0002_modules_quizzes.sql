-- Modules, sub-modules, practice quizzes and graded tests.
--
-- Course → modules → items. An item is a row in `lessons`:
--   kind 'video' : a video (is_intro marks a module's intro video, shown first in that module)
--   kind 'quiz'  : practice quiz, always open, unlimited attempts, must be passed to complete the course
--   kind 'test'  : graded test, opens once every video before it is complete, 2 attempts per day (India time)
-- Course order is: module position, then the module's intro video, then item position.

-- ─── Modules ──────────────────────────────────────────────────────────────
create table public.modules (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 140),
  description text not null default '' check (char_length(description) <= 2000),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index modules_course_idx on public.modules (course_id, position);

alter table public.lessons
  add column module_id    uuid references public.modules (id) on delete cascade,
  add column kind         text not null default 'video' check (kind in ('video', 'quiz', 'test')),
  add column is_intro     boolean not null default false,
  add column pass_percent integer not null default 70 check (pass_percent between 1 and 100);

-- Existing lessons go into one module per course, keeping their order.
insert into public.modules (course_id, title, position)
select id, 'Course content', 0 from public.courses;
update public.lessons l set module_id = m.id from public.modules m where m.course_id = l.course_id;
alter table public.lessons alter column module_id set not null;

create index lessons_module_idx on public.lessons (module_id, position);
create unique index lessons_one_intro_per_module on public.lessons (module_id) where is_intro;
alter table public.lessons add constraint lessons_intro_is_video check (not is_intro or kind = 'video');

-- An item's module must belong to the same course.
create or replace function public.lessons_module_same_course()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.modules m where m.id = new.module_id and m.course_id = new.course_id) then
    raise exception 'Module belongs to a different course';
  end if;
  return new;
end;
$$;
create trigger lessons_module_same_course before insert or update of module_id, course_id on public.lessons
  for each row execute function public.lessons_module_same_course();

-- ─── Questions ────────────────────────────────────────────────────────────
create table public.quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  kind        text not null check (kind in ('single', 'multiple', 'text')),
  prompt      text not null check (char_length(prompt) between 1 and 2000),
  points      integer not null default 1 check (points between 1 and 100),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index quiz_questions_lesson_idx on public.quiz_questions (lesson_id, position);

create table public.quiz_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 500),
  position    integer not null default 0
);
create index quiz_options_question_idx on public.quiz_options (question_id, position);

-- Answer keys (and explanations, which give answers away) live apart from questions so learners can never read them.
create table public.quiz_keys (
  question_id        uuid primary key references public.quiz_questions (id) on delete cascade,
  correct_option_ids uuid[] not null default '{}',
  accepted_answers   text[] not null default '{}',
  explanation        text not null default '' check (char_length(explanation) <= 2000)
);

-- ─── Attempts ─────────────────────────────────────────────────────────────
-- Written only by submit_quiz(); score and pass are frozen at submit time.
create table public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  lesson_id    uuid not null references public.lessons (id) on delete cascade,
  course_id    uuid not null references public.courses (id) on delete cascade,
  kind         text not null check (kind in ('quiz', 'test')),
  score        integer not null,
  max_score    integer not null,
  percent      integer not null,
  pass_percent integer not null,
  passed       boolean not null,
  answers      jsonb not null default '{}',
  created_at   timestamptz not null default now()
);
create index quiz_attempts_user_lesson_idx on public.quiz_attempts (user_id, lesson_id, created_at desc);

-- ─── Watch tracking ──────────────────────────────────────────────────────
-- Watched ranges per YouTube video ID, e.g. {"abc123xyz00": [[0, 120], [300, 410]]}.
alter table public.lesson_progress add column watched jsonb not null default '{}';

-- ─── Helpers ──────────────────────────────────────────────────────────────
-- Number of video items before p_lesson (in course order) that the current user hasn't completed.
create or replace function public.videos_left_before(p_lesson uuid)
returns integer language sql stable security definer set search_path = public as $$
  with ordered as (
    select l.id, l.kind, row_number() over (order by m.position, m.created_at, l.is_intro desc, l.position, l.created_at) as n
    from public.lessons l join public.modules m on m.id = l.module_id
    where l.course_id = (select course_id from public.lessons where id = p_lesson)
  )
  select count(*)::int from ordered o
  where o.kind = 'video'
    and o.n < (select n from ordered where id = p_lesson)
    and not exists (select 1 from public.lesson_progress p
                    where p.user_id = auth.uid() and p.lesson_id = o.id and p.completed_at is not null);
$$;

-- Graded-test attempts the current user has used today (India time).
create or replace function public.test_attempts_today(p_lesson uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.quiz_attempts
  where user_id = auth.uid() and lesson_id = p_lesson
    and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date;
$$;

create or replace function public.normalize_answer(t text)
returns text language sql immutable as $$
  select lower(regexp_replace(btrim(coalesce(t, '')), '\s+', ' ', 'g'));
$$;

-- Grades a submission. p_answers: {"<question id>": ["<option id>", ...]} or {"<question id>": "typed answer"}.
-- Enforces access, the test lock and the daily limit, saves the attempt and, on a pass, completes the item.
create or replace function public.submit_quiz(p_lesson uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_lesson public.lessons%rowtype;
  v_q record;
  v_given jsonb;
  v_sel uuid[];
  v_ok boolean;
  v_score int := 0;
  v_max int := 0;
  v_pct int;
  v_passed boolean;
  v_results jsonb := '[]'::jsonb;
  v_attempt uuid;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_lesson from public.lessons where id = p_lesson;
  if not found or v_lesson.kind not in ('quiz', 'test') then raise exception 'not_a_quiz'; end if;
  if not public.has_access(v_lesson.course_id) then raise exception 'no_access'; end if;

  -- One submission at a time per learner and quiz, so the daily limit can't be raced.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || p_lesson::text, 0));

  if v_lesson.kind = 'test' then
    if public.videos_left_before(p_lesson) > 0 then raise exception 'locked'; end if;
    if public.test_attempts_today(p_lesson) >= 2 then raise exception 'attempt_limit'; end if;
  end if;

  for v_q in
    select q.id, q.kind, q.points, coalesce(k.explanation, '') as explanation,
           coalesce(k.correct_option_ids, '{}') as correct, coalesce(k.accepted_answers, '{}') as accepted
    from public.quiz_questions q left join public.quiz_keys k on k.question_id = q.id
    where q.lesson_id = p_lesson order by q.position, q.created_at
  loop
    v_max := v_max + v_q.points;
    v_given := p_answers -> v_q.id::text;
    if v_q.kind = 'text' then
      v_ok := jsonb_typeof(v_given) = 'string'
        and public.normalize_answer(v_given #>> '{}') <> ''
        and public.normalize_answer(v_given #>> '{}') in (select public.normalize_answer(a) from unnest(v_q.accepted) a);
    else
      v_sel := case when jsonb_typeof(v_given) = 'array'
                    then array(select distinct x::uuid from jsonb_array_elements_text(v_given) x where x ~* '^[0-9a-f-]{36}$')
                    else '{}' end;
      v_ok := cardinality(v_q.correct) > 0 and v_sel @> v_q.correct and v_sel <@ v_q.correct;
    end if;
    if v_ok then v_score := v_score + v_q.points; end if;
    v_results := v_results || jsonb_build_object(
      'question_id', v_q.id, 'correct', v_ok,
      -- Practice quizzes show the right answer afterwards; graded tests don't.
      'correct_option_ids', case when v_lesson.kind = 'quiz' then to_jsonb(v_q.correct) else null end,
      'accepted_answers', case when v_lesson.kind = 'quiz' then to_jsonb(v_q.accepted) else null end,
      'explanation', case when v_lesson.kind = 'quiz' then to_jsonb(v_q.explanation) else null end
    );
  end loop;

  if v_max = 0 then raise exception 'no_questions'; end if;
  v_pct := floor(v_score * 100.0 / v_max);
  v_passed := v_pct >= v_lesson.pass_percent;

  insert into public.quiz_attempts (user_id, lesson_id, course_id, kind, score, max_score, percent, pass_percent, passed, answers)
  values (v_uid, p_lesson, v_lesson.course_id, v_lesson.kind, v_score, v_max, v_pct, v_lesson.pass_percent, v_passed, coalesce(p_answers, '{}'))
  returning id into v_attempt;

  if v_passed then
    insert into public.lesson_progress (user_id, lesson_id, course_id, completed_at, last_viewed_at)
    values (v_uid, p_lesson, v_lesson.course_id, now(), now())
    on conflict (user_id, lesson_id) do update
      set completed_at = coalesce(public.lesson_progress.completed_at, now()), last_viewed_at = now();
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt, 'score', v_score, 'max_score', v_max, 'percent', v_pct,
    'pass_percent', v_lesson.pass_percent, 'passed', v_passed, 'results', v_results,
    'attempts_left_today', case when v_lesson.kind = 'test' then greatest(0, 2 - public.test_attempts_today(p_lesson)) else null end
  );
end;
$$;
revoke all on function public.submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;
grant execute on function public.videos_left_before(uuid) to authenticated;
grant execute on function public.test_attempts_today(uuid) to authenticated;

-- ─── Row-level security ──────────────────────────────────────────────────
alter table public.modules        enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_options   enable row level security;
alter table public.quiz_keys      enable row level security;
alter table public.quiz_attempts  enable row level security;

-- modules: visible wherever the course is.
create policy modules_select on public.modules for select to anon, authenticated
  using (exists (
    select 1 from public.courses c where c.id = course_id
      and (c.status = 'published' or public.is_admin() or (c.status = 'archived' and public.has_access(c.id)))
  ));
create policy modules_admin_write on public.modules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- questions and options: only people with access to the course.
create policy quiz_questions_select on public.quiz_questions for select to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id and public.has_access(l.course_id)));
create policy quiz_questions_admin_write on public.quiz_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy quiz_options_select on public.quiz_options for select to authenticated
  using (exists (select 1 from public.quiz_questions q join public.lessons l on l.id = q.lesson_id
                 where q.id = question_id and public.has_access(l.course_id)));
create policy quiz_options_admin_write on public.quiz_options for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- answer keys: admins only.
create policy quiz_keys_admin on public.quiz_keys for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- attempts: read your own; no direct writes (submit_quiz runs as definer).
create policy quiz_attempts_select on public.quiz_attempts for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- progress: learners may only complete video items themselves; quizzes and tests complete through submit_quiz,
-- which runs as the table owner. Signed-in users (and admins acting as themselves) can't set or change it directly.
create or replace function public.guard_quiz_completion()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and tg_op = 'UPDATE'
     and (new.lesson_id is distinct from old.lesson_id or new.course_id is distinct from old.course_id
          or new.user_id is distinct from old.user_id) then
    raise exception 'Progress rows can''t be moved to another item';
  end if;
  if current_user in ('authenticated', 'anon')
     and (tg_op = 'INSERT' and new.completed_at is not null
          or tg_op = 'UPDATE' and new.completed_at is distinct from old.completed_at)
     and exists (select 1 from public.lessons l where l.id = new.lesson_id and l.kind <> 'video') then
    raise exception 'Quizzes and tests are completed by passing them';
  end if;
  return new;
end;
$$;
create trigger lesson_progress_guard_quiz before insert or update on public.lesson_progress
  for each row execute function public.guard_quiz_completion();
