-- =============================================================================
-- CareerLens AI Mentor — Chat History & Voice Session Transcripts (Optional)
-- =============================================================================

create table if not exists public.mentor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Career Chat',
  use_personal_context boolean not null default false,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mentor_conversations_user_id on public.mentor_conversations(user_id);
create index if not exists idx_mentor_conversations_updated_at on public.mentor_conversations(updated_at desc);

create trigger mentor_conversations_updated_at
  before update on public.mentor_conversations
  for each row execute function public.handle_updated_at();

alter table public.mentor_conversations enable row level security;

create policy "Users manage own mentor conversations"
  on public.mentor_conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
