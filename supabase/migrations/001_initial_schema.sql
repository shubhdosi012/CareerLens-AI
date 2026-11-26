-- =============================================================================
-- CareerLens AI — Initial PostgreSQL / Supabase Schema
-- =============================================================================
-- Creates all core tables, indexes, triggers, storage policies, and RLS rules.
-- Users can strictly access only their own private records, except explicitly
-- shared analysis reports where is_public = true.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Helper trigger function to maintain updated_at timestamps
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  target_role text default 'Software Engineer',
  target_industry text default 'Technology & SaaS',
  experience_level text default 'Mid-Level',
  theme_preference text default 'dark' check (theme_preference in ('dark', 'light')),
  public_share_default boolean default false,
  onboarding_completed boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on Supabase signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. resumes
-- -----------------------------------------------------------------------------
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text,
  file_type text,
  file_size integer,
  storage_path text,
  extracted_text text not null default '',
  structured_data jsonb not null default '{}'::jsonb,
  template_id text not null default 'modern',
  version_number integer not null default 1,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_id on public.resumes(user_id);
create index if not exists idx_resumes_created_at on public.resumes(created_at desc);

create trigger resumes_updated_at
  before update on public.resumes
  for each row execute function public.handle_updated_at();

alter table public.resumes enable row level security;

create policy "Users manage own resumes"
  on public.resumes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. resume_analyses
-- -----------------------------------------------------------------------------
create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  file_name text not null,
  target_role text not null,
  target_industry text not null,
  experience_level text not null,
  job_description text default '',
  ats_score integer not null check (ats_score >= 0 and ats_score <= 100),
  analysis_mode text not null default 'ai' check (analysis_mode in ('ai', 'demo')),
  result_payload jsonb not null,
  is_public boolean not null default false,
  share_slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resume_analyses_user_id on public.resume_analyses(user_id);
create index if not exists idx_resume_analyses_share_slug on public.resume_analyses(share_slug);
create index if not exists idx_resume_analyses_created_at on public.resume_analyses(created_at desc);

create trigger resume_analyses_updated_at
  before update on public.resume_analyses
  for each row execute function public.handle_updated_at();

alter table public.resume_analyses enable row level security;

create policy "Users manage own resume analyses"
  on public.resume_analyses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Public shared analyses are readable"
  on public.resume_analyses for select
  using (is_public = true);

-- -----------------------------------------------------------------------------
-- 4. job_matches
-- -----------------------------------------------------------------------------
create table if not exists public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  company_name text not null,
  role_title text not null,
  job_description text not null,
  match_percentage integer not null check (match_percentage >= 0 and match_percentage <= 100),
  analysis_mode text not null default 'ai' check (analysis_mode in ('ai', 'demo')),
  result_payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_job_matches_user_id on public.job_matches(user_id);
create index if not exists idx_job_matches_created_at on public.job_matches(created_at desc);

create trigger job_matches_updated_at
  before update on public.job_matches
  for each row execute function public.handle_updated_at();

alter table public.job_matches enable row level security;

create policy "Users manage own job matches"
  on public.job_matches for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. skill_profiles
-- -----------------------------------------------------------------------------
create table if not exists public.skill_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text not null,
  skills_payload jsonb not null default '[]'::jsonb,
  gap_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_skill_profiles_user_id on public.skill_profiles(user_id);

create trigger skill_profiles_updated_at
  before update on public.skill_profiles
  for each row execute function public.handle_updated_at();

alter table public.skill_profiles enable row level security;

create policy "Users manage own skill profiles"
  on public.skill_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 6. career_roadmaps
-- -----------------------------------------------------------------------------
create table if not exists public.career_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null,
  track_title text not null,
  current_level text not null,
  milestones jsonb not null default '[]'::jsonb,
  progress_percentage integer not null default 0 check (progress_percentage >= 0 and progress_percentage <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_career_roadmaps_user_id on public.career_roadmaps(user_id);

create trigger career_roadmaps_updated_at
  before update on public.career_roadmaps
  for each row execute function public.handle_updated_at();

alter table public.career_roadmaps enable row level security;

create policy "Users manage own career roadmaps"
  on public.career_roadmaps for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 7. interview_sessions
-- -----------------------------------------------------------------------------
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text not null,
  experience_level text not null,
  questions_payload jsonb not null default '[]'::jsonb,
  practiced_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_interview_sessions_user_id on public.interview_sessions(user_id);

create trigger interview_sessions_updated_at
  before update on public.interview_sessions
  for each row execute function public.handle_updated_at();

alter table public.interview_sessions enable row level security;

create policy "Users manage own interview sessions"
  on public.interview_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 8. job_applications
-- -----------------------------------------------------------------------------
create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null,
  role_title text not null,
  status text not null default 'Wishlist' check (status in ('Wishlist', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected')),
  applied_date date not null default current_date,
  job_link text default '',
  notes text default '',
  salary_range text default '',
  location text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_job_applications_user_id on public.job_applications(user_id);
create index if not exists idx_job_applications_status on public.job_applications(status);

create trigger job_applications_updated_at
  before update on public.job_applications
  for each row execute function public.handle_updated_at();

alter table public.job_applications enable row level security;

create policy "Users manage own job applications"
  on public.job_applications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 9. notifications
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null default 'system' check (category in ('analysis', 'match', 'roadmap', 'interview', 'system')),
  is_read boolean not null default false,
  action_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_is_read on public.notifications(is_read);

alter table public.notifications enable row level security;

create policy "Users manage own notifications"
  on public.notifications for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Storage bucket for uploaded resume files (private per user folder)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "Users can upload own resumes"
  on storage.objects for insert
  with check (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read own resumes"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own resumes"
  on storage.objects for delete
  using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
