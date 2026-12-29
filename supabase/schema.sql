create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  mode text not null check (mode in ('mixed', 'addition', 'subtraction', 'multiplication', 'division')),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  duration_seconds integer not null check (duration_seconds in (30, 60, 90)),
  score integer not null check (score >= 0),
  correct_count integer not null check (correct_count >= 0),
  attempted_count integer not null check (attempted_count >= correct_count),
  average_response_ms integer not null check (average_response_ms >= 0),
  completed_at timestamptz not null default now()
);

create index if not exists rounds_user_completed_idx
  on public.rounds (user_id, completed_at desc);

create index if not exists rounds_leaderboard_idx
  on public.rounds (mode, difficulty, score desc, completed_at desc);

alter table public.rounds enable row level security;

drop policy if exists "Users can insert their own rounds" on public.rounds;
create policy "Users can insert their own rounds"
  on public.rounds for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can read their own rounds" on public.rounds;
create policy "Users can read their own rounds"
  on public.rounds for select
  to authenticated
  using (auth.uid() = user_id);

grant select, insert on public.rounds to authenticated;
