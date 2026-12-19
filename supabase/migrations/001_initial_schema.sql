-- Mentor AI: Initial Supabase Schema with Row-Level Security (RLS)
-- Clean relational tables for private, cross-device dopamine regulation tracking.

create extension if not exists "pgcrypto";

-- Helper trigger function for updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. User Profiles & Coaching Preferences
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text default '',
  coaching_tone text not null default 'gentle'
    check (coaching_tone in ('gentle', 'direct', 'analytical')),
  screen_curfew text default '22:30',
  work_hours text default '09:00–17:30',
  guardrails jsonb not null default '[]'::jsonb,
  disclaimer_acknowledged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Automatically provision a profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Conversation Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_user_created
  on public.messages (user_id, created_at desc);

-- 3. Daily Check-Ins (Energy, Focus, Urge Intensity)
create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mental_energy smallint not null check (mental_energy between 1 and 5),
  focus smallint not null check (focus between 1 and 5),
  urge_intensity smallint not null check (urge_intensity between 1 and 5),
  note text default '',
  source text not null default 'manual' check (source in ('manual', 'chat')),
  created_at timestamptz not null default now()
);

create index if not exists idx_checkins_user_created
  on public.daily_checkins (user_id, created_at desc);

-- 4. Trigger Logs
create table if not exists public.trigger_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_id uuid references public.daily_checkins(id) on delete set null,
  trigger_tag text not null,
  intensity smallint check (intensity between 1 and 5),
  context text default '',
  source text not null default 'manual' check (source in ('manual', 'chat')),
  created_at timestamptz not null default now()
);

create index if not exists idx_triggers_user_created
  on public.trigger_logs (user_id, created_at desc);

-- 5. Focus Sessions (Midday Focus Blocks)
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_label text not null,
  planned_minutes smallint not null check (planned_minutes > 0),
  completed_minutes smallint not null default 0,
  status text not null default 'active'
    check (status in ('active', 'completed', 'interrupted')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create index if not exists idx_focus_sessions_user_started
  on public.focus_sessions (user_id, started_at desc);

-- 6. Saved Mentor Memories
create table if not exists public.mentor_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'preference'
    check (category in ('trigger', 'schedule', 'sleep', 'goal', 'guardrail', 'preference')),
  fact text not null,
  source text not null default 'chat' check (source in ('chat', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_memories_user
  on public.mentor_memories (user_id, created_at desc);

create trigger mentor_memories_updated_at
  before update on public.mentor_memories
  for each row execute function public.handle_updated_at();

-- 7. Daily Anchors (Morning Intention & Evening Wind-Down)
create table if not exists public.daily_anchors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  anchor_date date not null default current_date,
  morning_priorities jsonb not null default '[]'::jsonb,
  morning_completed_at timestamptz,
  evening_stabilized text default '',
  evening_drained text default '',
  evening_note text default '',
  evening_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, anchor_date)
);

create trigger daily_anchors_updated_at
  before update on public.daily_anchors
  for each row execute function public.handle_updated_at();

-- 8. Regulation Toolkit Quiet Wins
create table if not exists public.regulation_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tool_type text not null
    check (tool_type in ('urge_surfing', 'breathing', 'low_stim_activity')),
  activity_label text not null,
  duration_seconds integer not null default 120,
  helpful boolean not null default true,
  energy_level smallint check (energy_level between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists idx_resets_user_created
  on public.regulation_resets (user_id, created_at desc);

-- ============================================================================
-- Row-Level Security (RLS) Policies — Strict Per-User Isolation
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.trigger_logs enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.mentor_memories enable row level security;
alter table public.daily_anchors enable row level security;
alter table public.regulation_resets enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Messages
create policy "Users can view own messages"
  on public.messages for select using (auth.uid() = user_id);
create policy "Users can insert own messages"
  on public.messages for insert with check (auth.uid() = user_id);
create policy "Users can delete own messages"
  on public.messages for delete using (auth.uid() = user_id);

-- Daily Check-ins
create policy "Users can manage own check-ins"
  on public.daily_checkins for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger Logs
create policy "Users can manage own trigger logs"
  on public.trigger_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Focus Sessions
create policy "Users can manage own focus sessions"
  on public.focus_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Mentor Memories
create policy "Users can manage own mentor memories"
  on public.mentor_memories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Daily Anchors
create policy "Users can manage own daily anchors"
  on public.daily_anchors for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Regulation Resets
create policy "Users can manage own regulation resets"
  on public.regulation_resets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
