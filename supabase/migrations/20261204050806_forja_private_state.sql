-- FORJA pilot: one atomic document per user; canonical daily checklist shared by all views.
create table public.forja_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  version integer not null default 0 check (version >= 0),
  updated_at timestamptz not null default now(),
  constraint valid_state check (
    jsonb_typeof(payload) = 'object'
    and payload ?& array['schema','goal','checks','events']
    and payload->>'schema' = '1'
    and jsonb_typeof(payload->'goal') = 'object'
    and jsonb_typeof(payload->'checks') = 'object'
    and jsonb_typeof(payload->'events') = 'array'
    and octet_length(payload::text) <= 2000000
  )
);
alter table public.forja_state enable row level security;
alter table public.forja_state force row level security;
revoke all on public.forja_state from public, anon, authenticated;
grant select, insert, update, delete on public.forja_state to authenticated;
create policy owner_select on public.forja_state for select to authenticated using ((select auth.uid()) = user_id);
create policy owner_insert on public.forja_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy owner_update on public.forja_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy owner_delete on public.forja_state for delete to authenticated using ((select auth.uid()) = user_id);

create function public.forja_update_version() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.version <> old.version + 1 then
    raise exception 'Invalid state version' using errcode = '23514';
  end if;
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.forja_update_version() from public, anon, authenticated;
create trigger forja_version before update on public.forja_state for each row execute function public.forja_update_version();
comment on table public.forja_state is 'Private FORJA user state v1. Atomic optimistic concurrency; one active goal per document.';
