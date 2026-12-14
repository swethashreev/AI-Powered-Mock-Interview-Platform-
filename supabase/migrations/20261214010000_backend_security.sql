alter table public.profiles
  add column if not exists full_name text,
  add column if not exists profile_picture text,
  add column if not exists preferred_job_role text,
  add column if not exists experience_level text;

alter table public.profiles drop constraint if exists profiles_role_check;

update public.profiles
set full_name = coalesce(nullif(full_name, ''), display_name, ''),
    role = case when role = 'user' then 'student' else role end;

alter table public.profiles
  alter column full_name set default '',
  alter column role set default 'student',
  drop constraint if exists profiles_role_check,
  add constraint profiles_role_check check (role in ('student', 'admin')),
  drop constraint if exists profiles_experience_level_check,
  add constraint profiles_experience_level_check
    check (experience_level is null or experience_level in ('Beginner', 'Intermediate', 'Advanced'));

alter table public.interviews
  add column if not exists duration integer,
  add column if not exists started_at timestamptz;

update public.interviews
set duration = coalesce(duration, duration_minutes),
    started_at = coalesce(started_at, created_at);
alter table public.interviews
  alter column duration set not null,
  alter column started_at set not null;

alter table public.interview_questions
  add column if not exists question_order integer;

update public.interview_questions set question_order = sort_order where question_order is null;
alter table public.interview_questions
  alter column question_order set default 0,
  alter column question_order set not null;

alter table public.user_answers
  add column if not exists answer_duration integer,
  add column if not exists submitted_at timestamptz;

update public.user_answers set submitted_at = created_at where submitted_at is null;
alter table public.user_answers alter column submitted_at set not null;

alter table public.interview_results
  add column if not exists weaknesses jsonb not null default '[]'::jsonb,
  add column if not exists improvement_suggestions jsonb not null default '[]'::jsonb,
  add column if not exists report_storage_path text;

update public.interview_results
set weaknesses = case when weaknesses = '[]'::jsonb then improvement_areas else weaknesses end,
    improvement_suggestions = case when improvement_suggestions = '[]'::jsonb then improvement_areas else improvement_suggestions end;

alter table public.bookmarked_questions
  alter column question_id drop not null,
  add column if not exists question_text text,
  add column if not exists category text;

alter table public.bookmarked_questions
  drop constraint if exists bookmarked_questions_has_question_check,
  add constraint bookmarked_questions_has_question_check
    check (question_id is not null or (question_text is not null and category is not null));

alter table public.resumes
  add column if not exists file_url text,
  add column if not exists extracted_text text,
  add column if not exists uploaded_at timestamptz;

update public.resumes
set file_url = file_path,
    uploaded_at = coalesce(uploaded_at, created_at);
alter table public.resumes
  alter column file_url set not null,
  alter column uploaded_at set not null;

alter table public.achievements
  add column if not exists achievement_name text;

update public.achievements set achievement_name = title where achievement_name is null;
alter table public.achievements alter column achievement_name set default '';

alter table public.performance_analytics
  alter column metric_name drop not null,
  alter column metric_value drop not null,
  add column if not exists overall_score numeric,
  add column if not exists technical_score numeric,
  add column if not exists communication_score numeric;

create index if not exists resumes_file_url_idx on public.resumes(file_url);
create index if not exists user_answers_submitted_idx on public.user_answers(interview_id, submitted_at);
create unique index if not exists interview_questions_followup_idx
  on public.interview_questions(interview_id, sort_order)
  where interview_id is not null and is_follow_up;
with ranked_metrics as (
  select id, row_number() over (
    partition by user_id, interview_id, metric_name
    order by recorded_at desc, id
  ) as row_num
  from public.performance_analytics
  where interview_id is not null and metric_name is not null
)
delete from public.performance_analytics
where id in (select id from ranked_metrics where row_num > 1);
create unique index if not exists performance_analytics_interview_metric_idx
  on public.performance_analytics(user_id, interview_id, metric_name);

create or replace function public.sync_interviewiq_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.full_name := coalesce(nullif(new.full_name, ''), new.display_name, '');
    new.display_name := new.full_name;
  elsif new.full_name is distinct from old.full_name then
    new.display_name := coalesce(new.full_name, '');
  elsif new.display_name is distinct from old.display_name then
    new.full_name := coalesce(new.display_name, '');
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_sync_interviewiq_fields on public.profiles;
create trigger profiles_sync_interviewiq_fields
before insert or update on public.profiles
for each row execute procedure public.sync_interviewiq_profile_fields();

create or replace function public.sync_interviewiq_interview_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.duration is null then
    new.duration := new.duration_minutes;
  elsif new.duration_minutes is null or new.duration <> new.duration_minutes then
    new.duration_minutes := new.duration;
  end if;
  new.started_at := coalesce(new.started_at, new.created_at, now());
  return new;
end;
$$;

drop trigger if exists interviews_sync_interviewiq_fields on public.interviews;
create trigger interviews_sync_interviewiq_fields
before insert or update on public.interviews
for each row execute procedure public.sync_interviewiq_interview_fields();

create or replace function public.sync_interviewiq_question_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.question_order is null or (new.question_order = 0 and new.sort_order <> 0) then
      new.question_order := new.sort_order;
    else
      new.sort_order := new.question_order;
    end if;
  elsif new.question_order is distinct from old.question_order then
    new.sort_order := new.question_order;
  elsif new.sort_order is distinct from old.sort_order then
    new.question_order := new.sort_order;
  end if;
  return new;
end;
$$;

drop trigger if exists interview_questions_sync_order on public.interview_questions;
create trigger interview_questions_sync_order
before insert or update on public.interview_questions
for each row execute procedure public.sync_interviewiq_question_order();

create or replace function public.sync_interviewiq_answer_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.submitted_at := coalesce(new.submitted_at, new.created_at, now());
  return new;
end;
$$;

drop trigger if exists user_answers_sync_interviewiq_fields on public.user_answers;
create trigger user_answers_sync_interviewiq_fields
before insert or update on public.user_answers
for each row execute procedure public.sync_interviewiq_answer_fields();

create or replace function public.sync_interviewiq_result_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.improvement_areas <> '[]'::jsonb then
      new.weaknesses := new.improvement_areas;
      new.improvement_suggestions := new.improvement_areas;
    elsif new.weaknesses <> '[]'::jsonb then
      new.improvement_areas := new.weaknesses;
      new.improvement_suggestions := new.weaknesses;
    elsif new.improvement_suggestions <> '[]'::jsonb then
      new.improvement_areas := new.improvement_suggestions;
      new.weaknesses := new.improvement_suggestions;
    end if;
  elsif new.improvement_areas is distinct from old.improvement_areas then
    new.weaknesses := new.improvement_areas;
    new.improvement_suggestions := new.improvement_areas;
  elsif new.weaknesses is distinct from old.weaknesses then
    new.improvement_areas := new.weaknesses;
    new.improvement_suggestions := new.weaknesses;
  elsif new.improvement_suggestions is distinct from old.improvement_suggestions then
    new.improvement_areas := new.improvement_suggestions;
    new.weaknesses := new.improvement_suggestions;
  end if;
  return new;
end;
$$;

drop trigger if exists interview_results_sync_interviewiq_fields on public.interview_results;
create trigger interview_results_sync_interviewiq_fields
before insert or update on public.interview_results
for each row execute procedure public.sync_interviewiq_result_fields();

create or replace function public.sync_interviewiq_resume_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.file_url is null then new.file_url := new.file_path; end if;
  if new.file_path is null then new.file_path := new.file_url; end if;
  new.uploaded_at := coalesce(new.uploaded_at, new.created_at, now());
  return new;
end;
$$;

drop trigger if exists resumes_sync_interviewiq_fields on public.resumes;
create trigger resumes_sync_interviewiq_fields
before insert or update on public.resumes
for each row execute procedure public.sync_interviewiq_resume_fields();

create or replace function public.sync_interviewiq_achievement_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.achievement_name is null or new.achievement_name = '' then
    new.achievement_name := new.title;
  elsif tg_op = 'UPDATE' and new.achievement_name is distinct from old.achievement_name then
    new.title := new.achievement_name;
  elsif tg_op = 'UPDATE' and new.title is distinct from old.title then
    new.achievement_name := new.title;
  end if;
  return new;
end;
$$;

drop trigger if exists achievements_sync_interviewiq_fields on public.achievements;
create trigger achievements_sync_interviewiq_fields
before insert or update on public.achievements
for each row execute procedure public.sync_interviewiq_achievement_fields();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student'
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      display_name = excluded.display_name;
  return new;
end;
$$;

revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, full_name, profile_picture, preferred_job_role, experience_level)
  on public.profiles to authenticated;

create table if not exists public.ai_request_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0
);
alter table public.ai_request_limits enable row level security;
revoke all on public.ai_request_limits from anon, authenticated;

create or replace function public.consume_ai_request()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  allowed boolean;
begin
  if caller is null then return false; end if;
  insert into public.ai_request_limits (user_id, window_started_at, request_count)
  values (caller, now(), 1)
  on conflict (user_id) do update
  set window_started_at = case
        when public.ai_request_limits.window_started_at < now() - interval '1 minute' then now()
        else public.ai_request_limits.window_started_at
      end,
      request_count = case
        when public.ai_request_limits.window_started_at < now() - interval '1 minute' then 1
        else public.ai_request_limits.request_count + 1
      end;
  select request_count <= 15 into allowed
  from public.ai_request_limits where user_id = caller;
  return coalesce(allowed, false);
end;
$$;
revoke all on function public.consume_ai_request() from public;
grant execute on function public.consume_ai_request() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-images', 'profile-images', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('resumes', 'resumes', false, 4194304, array['application/pdf']),
  ('interview-reports', 'interview-reports', false, 10485760, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload own profile images" on storage.objects;
create policy "Users upload own profile images" on storage.objects for insert to authenticated
with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users read own profile images" on storage.objects;
create policy "Users read own profile images" on storage.objects for select to authenticated
using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users update own profile images" on storage.objects;
create policy "Users update own profile images" on storage.objects for update to authenticated
using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own profile images" on storage.objects;
create policy "Users delete own profile images" on storage.objects for delete to authenticated
using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users upload own resumes in resumes bucket" on storage.objects;
create policy "Users upload own resumes in resumes bucket" on storage.objects for insert to authenticated
with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users read own resumes in resumes bucket" on storage.objects;
create policy "Users read own resumes in resumes bucket" on storage.objects for select to authenticated
using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users update own resumes in resumes bucket" on storage.objects;
create policy "Users update own resumes in resumes bucket" on storage.objects for update to authenticated
using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own resumes in resumes bucket" on storage.objects;
create policy "Users delete own resumes in resumes bucket" on storage.objects for delete to authenticated
using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users upload own interview reports" on storage.objects;
create policy "Users upload own interview reports" on storage.objects for insert to authenticated
with check (bucket_id = 'interview-reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users read own interview reports" on storage.objects;
create policy "Users read own interview reports" on storage.objects for select to authenticated
using (bucket_id = 'interview-reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users update own interview reports" on storage.objects;
create policy "Users update own interview reports" on storage.objects for update to authenticated
using (bucket_id = 'interview-reports' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'interview-reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own interview reports" on storage.objects;
create policy "Users delete own interview reports" on storage.objects for delete to authenticated
using (bucket_id = 'interview-reports' and (storage.foldername(name))[1] = (select auth.uid())::text);
