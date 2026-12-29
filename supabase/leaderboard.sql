create or replace function public.get_leaderboard(p_mode text, p_difficulty text)
returns table (
  rank integer,
  display_name text,
  score integer,
  average_response_ms integer,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with best_per_player as (
    select distinct on (user_id)
      user_id,
      case
        when display_name ~ '^[A-Za-z0-9 _-]{2,30}$' then btrim(display_name)
        else 'Player'
      end as display_name,
      score,
      average_response_ms,
      completed_at
    from public.rounds
    where mode = p_mode
      and difficulty = p_difficulty
      and p_mode in ('mixed', 'addition', 'subtraction', 'multiplication', 'division')
      and p_difficulty in ('easy', 'medium', 'hard')
    order by user_id, score desc, completed_at asc
  ),
  ranked_players as (
    select
      row_number() over (order by score desc, completed_at asc, display_name asc)::integer as rank,
      display_name,
      score,
      average_response_ms,
      completed_at
    from best_per_player
  )
  select rank, display_name, score, average_response_ms, completed_at
  from ranked_players
  where rank <= 10
  order by rank;
$$;

revoke all on function public.get_leaderboard(text, text) from public, anon, authenticated;
grant execute on function public.get_leaderboard(text, text) to anon, authenticated;
