-- Apply with `supabase db push` or paste into the Supabase SQL editor.
create type public.app_role as enum ('public', 'supervisor', 'reviewer', 'patrol', 'municipal', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role public.app_role not null default 'public',
  username text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users can read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Users can update their own display name" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = (select p.role from public.profiles p where p.id = (select auth.uid())));

create table public.workflow_state (
  id boolean primary key default true check (id),
  state jsonb not null default '{"reports":[],"sos":[],"units":[],"tasks":[],"lights":[],"notices":[],"audit":[],"client_keys":[],"seq":1}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.workflow_state enable row level security;
-- No client policy: workflow data must only be accessed from trusted server code.
insert into public.workflow_state (id) values (true) on conflict do nothing;

create table public.rate_limits (
  key text primary key,
  window_started_at timestamptz not null,
  count integer not null check (count >= 0),
  updated_at timestamptz not null default now()
);
alter table public.rate_limits enable row level security;

create or replace function public.consume_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare allowed boolean;
begin
  if p_limit < 1 or p_window_seconds < 1 then raise exception 'Invalid rate limit'; end if;
  insert into public.rate_limits as current (key, window_started_at, count, updated_at)
  values (p_key, now(), 1, now())
  on conflict (key) do update set
    window_started_at = case when current.window_started_at <= now() - make_interval(secs => p_window_seconds) then now() else current.window_started_at end,
    count = case when current.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1 else current.count + 1 end,
    updated_at = now()
  returning count <= p_limit into allowed;
  return allowed;
end;
$$;
revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to anon, authenticated, service_role;

create or replace function public.save_workflow_state(p_state jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workflow_state (id, state, updated_at) values (true, p_state, now())
  on conflict (id) do update set state = excluded.state, updated_at = now();
end;
$$;
revoke all on function public.save_workflow_state(jsonb) from public, anon, authenticated;
grant execute on function public.save_workflow_state(jsonb) to service_role;
create or replace function public.load_workflow_state()
returns jsonb language sql security definer set search_path = '' as $$
  select state from public.workflow_state where id = true;
$$;
revoke all on function public.load_workflow_state() from public, anon, authenticated;
grant execute on function public.load_workflow_state() to service_role;

-- Only trusted administrators may assign non-public roles. Provision authority
-- accounts through the Supabase Auth dashboard, then update profiles.role using
-- the SQL editor/service role; never accept role from a public signup request.
