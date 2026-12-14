create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_role text not null,
  experience_level text not null check (experience_level in ('Beginner', 'Intermediate', 'Advanced')),
  interview_type text not null,
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  question_count integer not null check (question_count in (1, 5, 10, 15, 20)),
  duration_minutes integer not null check (duration_minutes in (15, 30, 45)),
  language text not null default 'English',
  company_name text,
  status text not null default 'in_progress' check (status in ('in_progress', 'paused', 'completed', 'abandoned')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid references public.interviews(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  job_role text,
  question_text text not null,
  question_type text not null default 'technical',
  sort_order integer not null default 0,
  is_follow_up boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.user_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  interview_id uuid not null references public.interviews(id) on delete cascade,
  question_id uuid not null references public.interview_questions(id) on delete cascade,
  answer_text text not null,
  evaluation jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (question_id)
);

create table if not exists public.interview_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  interview_id uuid not null unique references public.interviews(id) on delete cascade,
  overall_score integer not null check (overall_score between 0 and 100),
  technical_score integer not null check (technical_score between 0 and 100),
  communication_score integer not null check (communication_score between 0 and 100),
  relevance_score integer not null check (relevance_score between 0 and 100),
  completeness_score integer not null default 0 check (completeness_score between 0 and 100),
  problem_solving_score integer not null default 0 check (problem_solving_score between 0 and 100),
  structure_score integer not null default 0 check (structure_score between 0 and 100),
  strengths jsonb not null default '[]'::jsonb,
  improvement_areas jsonb not null default '[]'::jsonb,
  suggested_topics jsonb not null default '[]'::jsonb,
  practice_questions jsonb not null default '[]'::jsonb,
  improvement_plan jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.performance_analytics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  interview_id uuid references public.interviews(id) on delete set null,
  metric_name text not null,
  metric_value numeric not null,
  recorded_at timestamptz not null default now()
);

create table if not exists public.bookmarked_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  question_id uuid not null references public.interview_questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, question_id)
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  interview_id uuid references public.interviews(id) on delete set null,
  file_path text not null,
  file_name text not null,
  consent_given boolean not null default false check (consent_given = true),
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  achievement_key text not null,
  title text not null,
  description text not null default '',
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_key)
);

create index if not exists interviews_user_created_idx on public.interviews(user_id, created_at desc);
create index if not exists interviews_type_created_idx on public.interviews(interview_type, created_at desc);
create index if not exists interview_questions_interview_order_idx on public.interview_questions(interview_id, sort_order);
create index if not exists interview_questions_role_type_idx on public.interview_questions(job_role, question_type) where interview_id is null;
create index if not exists user_answers_user_created_idx on public.user_answers(user_id, created_at desc);
create index if not exists user_answers_interview_idx on public.user_answers(interview_id);
create index if not exists interview_results_user_created_idx on public.interview_results(user_id, created_at desc);
create index if not exists performance_analytics_user_recorded_idx on public.performance_analytics(user_id, recorded_at desc);
create index if not exists bookmarked_questions_user_idx on public.bookmarked_questions(user_id, created_at desc);
create index if not exists resumes_user_idx on public.resumes(user_id, created_at desc);
create index if not exists achievements_user_idx on public.achievements(user_id, earned_at desc);

insert into public.interview_questions (job_role, question_text, question_type, sort_order)
select seed.job_role, seed.question_text, seed.question_type, seed.sort_order
from (values
  ('Software Developer', 'Walk me through how you would investigate a production issue that only affects a small percentage of requests.', 'technical', 1),
  ('Software Developer', 'Tell me about a time you had to make a trade-off between delivery speed and maintainability.', 'behavioral', 2),
  ('Frontend Developer', 'How would you make a complex, data-heavy interface accessible and responsive?', 'technical', 1),
  ('Frontend Developer', 'Describe how you would diagnose a performance regression in a web application.', 'technical', 2),
  ('Backend Developer', 'How would you design an API endpoint that needs to handle retries without duplicating work?', 'technical', 1),
  ('Backend Developer', 'Tell me about a technical decision you changed after reviewing evidence or feedback.', 'behavioral', 2),
  ('Python Developer', 'When might you choose an iterator or generator instead of building a complete list?', 'technical', 1),
  ('Java Developer', 'How do you approach diagnosing a concurrency issue that is difficult to reproduce?', 'technical', 1),
  ('Data Analyst', 'How would you validate that a metric is trustworthy before sharing it with stakeholders?', 'technical', 1),
  ('Cybersecurity Analyst', 'How would you prioritize findings when an assessment produces more issues than the team can address at once?', 'technical', 1),
  ('Product Manager', 'Tell me about a time you used customer evidence to change a product priority.', 'behavioral', 1),
  ('Software Developer', 'What is one area of your work you would like to improve, and how are you approaching it?', 'hr', 3)
) as seed(job_role, question_text, question_type, sort_order)
where not exists (
  select 1 from public.interview_questions existing
  where existing.interview_id is null
    and existing.created_by is null
    and existing.question_text = seed.question_text
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.touch_profile()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set last_active_at = now() where id = (select auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.touch_profile() from public;
grant execute on function public.touch_profile() to authenticated;

alter table public.profiles enable row level security;
alter table public.interviews enable row level security;
alter table public.interview_questions enable row level security;
alter table public.user_answers enable row level security;
alter table public.interview_results enable row level security;
alter table public.performance_analytics enable row level security;
alter table public.bookmarked_questions enable row level security;
alter table public.resumes enable row level security;
alter table public.achievements enable row level security;

drop policy if exists "Profiles visible to owner and admins" on public.profiles;
create policy "Profiles visible to owner and admins" on public.profiles for select to authenticated
using ((select auth.uid()) = id or (select public.is_admin()));
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

drop policy if exists "Owners and admins read interviews" on public.interviews;
create policy "Owners and admins read interviews" on public.interviews for select to authenticated
using ((select auth.uid()) = user_id or (select public.is_admin()));
drop policy if exists "Owners create interviews" on public.interviews;
create policy "Owners create interviews" on public.interviews for insert to authenticated
with check ((select auth.uid()) = user_id);
drop policy if exists "Owners update interviews" on public.interviews;
create policy "Owners update interviews" on public.interviews for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Owners delete interviews" on public.interviews;
create policy "Owners delete interviews" on public.interviews for delete to authenticated
using ((select auth.uid()) = user_id);
drop policy if exists "Admins manage interviews" on public.interviews;
create policy "Admins manage interviews" on public.interviews for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Read own and curated questions" on public.interview_questions;
create policy "Read own and curated questions" on public.interview_questions for select to authenticated
using (
  (interview_id is null and created_by is null)
  or exists (select 1 from public.interviews i where i.id = interview_id and i.user_id = (select auth.uid()))
  or (select public.is_admin())
);
drop policy if exists "Owners add interview questions" on public.interview_questions;
create policy "Owners add interview questions" on public.interview_questions for insert to authenticated
with check (exists (select 1 from public.interviews i where i.id = interview_id and i.user_id = (select auth.uid())));
drop policy if exists "Admins manage questions" on public.interview_questions;
create policy "Admins manage questions" on public.interview_questions for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Owners read answers" on public.user_answers;
create policy "Owners read answers" on public.user_answers for select to authenticated
using (exists (select 1 from public.interviews i where i.id = interview_id and i.user_id = (select auth.uid())));
drop policy if exists "Owners add answers" on public.user_answers;
create policy "Owners add answers" on public.user_answers for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.interviews i where i.id = interview_id and i.user_id = (select auth.uid()))
  and exists (select 1 from public.interview_questions q where q.id = question_id and q.interview_id = interview_id)
);
drop policy if exists "Owners update answers" on public.user_answers;
create policy "Owners update answers" on public.user_answers for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Admins read answers" on public.user_answers;
create policy "Admins read answers" on public.user_answers for select to authenticated
using ((select public.is_admin()));

drop policy if exists "Owners read results" on public.interview_results;
create policy "Owners read results" on public.interview_results for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists "Owners create results" on public.interview_results;
create policy "Owners create results" on public.interview_results for insert to authenticated
with check (user_id = (select auth.uid()) and exists (select 1 from public.interviews i where i.id = interview_id and i.user_id = (select auth.uid())));
drop policy if exists "Owners update results" on public.interview_results;
create policy "Owners update results" on public.interview_results for update to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Admins read results" on public.interview_results;
create policy "Admins read results" on public.interview_results for select to authenticated
using ((select public.is_admin()));

drop policy if exists "Users manage own analytics" on public.performance_analytics;
create policy "Users manage own analytics" on public.performance_analytics for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Admins read analytics" on public.performance_analytics;
create policy "Admins read analytics" on public.performance_analytics for select to authenticated
using ((select public.is_admin()));

drop policy if exists "Users manage own bookmarks" on public.bookmarked_questions;
create policy "Users manage own bookmarks" on public.bookmarked_questions for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Owners read own resumes" on public.resumes;
create policy "Owners read own resumes" on public.resumes for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists "Owners add own resumes" on public.resumes;
create policy "Owners add own resumes" on public.resumes for insert to authenticated
with check (user_id = (select auth.uid()) and consent_given = true);
drop policy if exists "Owners delete own resumes" on public.resumes;
create policy "Owners delete own resumes" on public.resumes for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users read own achievements" on public.achievements;
create policy "Users read own achievements" on public.achievements for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists "Admins manage achievements" on public.achievements;
create policy "Admins manage achievements" on public.achievements for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-resumes', 'private-resumes', false, 4194304, array['application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 4194304, allowed_mime_types = array['application/pdf'];

drop policy if exists "Users upload own resumes" on storage.objects;
create policy "Users upload own resumes" on storage.objects for insert to authenticated
with check (bucket_id = 'private-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users read own resumes" on storage.objects;
create policy "Users read own resumes" on storage.objects for select to authenticated
using (bucket_id = 'private-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own resumes" on storage.objects;
create policy "Users delete own resumes" on storage.objects for delete to authenticated
using (bucket_id = 'private-resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Grant admin access only through the SQL editor, not through client profile updates:
-- update public.profiles set role = 'admin' where email = 'admin@example.com';
