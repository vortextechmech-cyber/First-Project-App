revoke insert on table public.rounds from anon, authenticated;

drop policy if exists "Users can insert their own rounds" on public.rounds;
