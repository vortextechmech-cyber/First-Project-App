revoke insert on table public.rounds from anon, authenticated;
grant insert, select on table public.rounds to service_role;

drop policy if exists "Users can insert their own rounds" on public.rounds;
