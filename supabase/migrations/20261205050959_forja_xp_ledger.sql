create schema if not exists forja_private;
revoke all on schema forja_private from public, anon, authenticated;

create table public.forja_xp (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  milestone text not null,
  points integer generated always as (case kind
    when 'task' then 10 when 'study' then 30 when 'workout' then 20
    when 'module' then 150 when 'course' then 500 when 'track' then 1000 when 'week' then 100
    end) stored not null,
  recorded_at timestamptz not null default now(),
  primary key (user_id,kind,milestone)
);
alter table public.forja_xp enable row level security;
alter table public.forja_xp force row level security;
revoke all on public.forja_xp from public, anon, authenticated;
grant select on public.forja_xp to authenticated;
create policy forja_xp_read on public.forja_xp for select to authenticated
  using (user_id = (select auth.uid()));

create function public.forja_xp_total() returns bigint
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(points),0) from public.forja_xp where user_id = (select auth.uid());
$$;
revoke all on function public.forja_xp_total() from public, anon, authenticated;
grant execute on function public.forja_xp_total() to authenticated;

-- This trigger alone can credit XP. It accepts no RPC calls or point values.
create function forja_private.credit_xp() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  previous jsonb := '{}'::jsonb;
  entry record;
  day_text text;
  task_id text;
  active_goal text := new.payload #>> '{goal,id}';
  course_ids text[] := array['it-support','network','linux','cyber','endpoint','js1','js2','python2'];
  completed jsonb := new.payload #> '{journey,completed}';
  week_start date;
  i integer;
begin
  if auth.uid() is distinct from new.user_id then return new; end if;
  if tg_op = 'UPDATE' then previous := old.payload->'checks'; end if;
  for entry in select key,value from jsonb_each(new.payload->'checks')
     where value->'done' = 'true'::jsonb and (previous->key->'done') is distinct from 'true'::jsonb
  loop
    day_text := entry.value->>'date';
    task_id := entry.value->>'id';
    if day_text is null or task_id is null or entry.key <> day_text || ':' || task_id
       or day_text !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'
       or not pg_input_is_valid(day_text,'date') then continue; end if;
    if day_text::date > (now() at time zone 'America/Sao_Paulo')::date then continue; end if;
    if task_id in ('sleep','food') then
      insert into public.forja_xp(user_id,kind,milestone) values(new.user_id,'task',entry.key) on conflict do nothing;
    elsif task_id in ('pushups','abs') and extract(isodow from day_text::date) in (1,3,5) then
      if new.payload->'checks'->(day_text || ':pushups')->'done' = 'true'::jsonb
         and new.payload->'checks'->(day_text || ':abs')->'done' = 'true'::jsonb then
        insert into public.forja_xp(user_id,kind,milestone) values(new.user_id,'workout',day_text) on conflict do nothing;
      end if;
    elsif extract(isodow from day_text::date) between 1 and 5 then
      if task_id = 'cisco-study' and new.payload #> '{journey,track}' = 'true'::jsonb then
        insert into public.forja_xp(user_id,kind,milestone) values(new.user_id,'study',day_text) on conflict do nothing;
      elsif active_goal ~ '^[a-f0-9-]{36}$'
         and task_id = 'study:' || active_goal || ':' || (entry.value->>'lesson')
         and entry.value->>'lesson' ~ '^(0|[1-9][0-9]?)$'
         and jsonb_typeof(new.payload #> '{goal,lessons}') = 'array' then
        if (entry.value->>'lesson')::integer < jsonb_array_length(new.payload #> '{goal,lessons}') then
          insert into public.forja_xp(user_id,kind,milestone) values
            (new.user_id,'study',day_text),(new.user_id,'module',task_id) on conflict do nothing;
        end if;
      end if;
      week_start := day_text::date - (extract(isodow from day_text::date)::integer - 1);
      if (select count(*) from public.forja_xp where user_id=new.user_id and kind='study'
          and milestone between to_char(week_start,'YYYY-MM-DD') and to_char(week_start+4,'YYYY-MM-DD')) = 5 then
        insert into public.forja_xp(user_id,kind,milestone)
          values(new.user_id,'week',to_char(week_start,'YYYY-MM-DD')) on conflict do nothing;
      end if;
    end if;
  end loop;

  if jsonb_typeof(completed) = 'array' and new.payload #> '{journey,track}' = 'true'::jsonb then
    for i in 1..cardinality(course_ids) loop
      exit when (completed->>(i-1)) is distinct from course_ids[i];
      insert into public.forja_xp(user_id,kind,milestone) values(new.user_id,'course',course_ids[i]) on conflict do nothing;
      if i = cardinality(course_ids) then
        insert into public.forja_xp(user_id,kind,milestone) values(new.user_id,'track','cisco') on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function forja_private.credit_xp() from public, anon, authenticated;
create trigger forja_xp_credit after insert or update of payload on public.forja_state
  for each row execute function forja_private.credit_xp();
