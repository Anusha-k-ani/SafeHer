-- SurakshaSetu production-shaped ops schema (relational + realtime).
-- Extends existing profiles / app_role / rate_limits.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Jurisdictions (minimal hierarchy for later station scoping)
-- ---------------------------------------------------------------------------
create table if not exists public.jurisdictions (
  id text primary key,
  kind text not null check (kind in ('state', 'district', 'station')),
  name text not null,
  parent_id text references public.jurisdictions(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.jurisdictions enable row level security;

insert into public.jurisdictions (id, kind, name, parent_id) values
  ('state-karnataka', 'state', 'Karnataka', null),
  ('district-kalaburagi', 'district', 'Kalaburagi', 'state-karnataka'),
  ('district-bengaluru-urban', 'district', 'Bengaluru Urban', 'state-karnataka'),
  ('station-demo-kalaburagi', 'station', 'Demo Station Kalaburagi', 'district-kalaburagi')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Officer profiles + shifts
-- ---------------------------------------------------------------------------
create table if not exists public.officer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  station_id text references public.jurisdictions(id) on delete set null,
  badge_label text not null default '',
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.officer_profiles enable row level security;

create table if not exists public.officer_shifts (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('on_duty', 'break', 'off_duty')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  note text not null default ''
);
create index if not exists officer_shifts_user_idx on public.officer_shifts(user_id, started_at desc);
alter table public.officer_shifts enable row level security;

-- ---------------------------------------------------------------------------
-- Incidents
-- ---------------------------------------------------------------------------
create table if not exists public.incidents (
  id text primary key,
  owner_id text not null,
  category text not null,
  when_mode text not null check (when_mode in ('now', 'past')),
  occurred_at timestamptz not null,
  description text not null default '',
  location jsonb not null default '{}'::jsonb,
  status text not null check (status in ('submitted', 'under_review', 'verified', 'flagged')),
  flag_reason text,
  client_id text,
  simulated boolean not null default false,
  review_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists incidents_owner_idx on public.incidents(owner_id);
create index if not exists incidents_status_idx on public.incidents(status);
create unique index if not exists incidents_owner_client_uidx on public.incidents(owner_id, client_id) where client_id is not null;
alter table public.incidents enable row level security;

create table if not exists public.incident_events (
  id text primary key,
  incident_id text not null references public.incidents(id) on delete cascade,
  actor_id text not null,
  status text not null,
  note text not null default '',
  at timestamptz not null default now()
);
create index if not exists incident_events_incident_idx on public.incident_events(incident_id, at desc);
alter table public.incident_events enable row level security;

-- ---------------------------------------------------------------------------
-- SOS
-- ---------------------------------------------------------------------------
create table if not exists public.sos_events (
  id text primary key,
  owner_id text not null,
  status text not null,
  location jsonb not null default '{}'::jsonb,
  suggested_unit_id text,
  assigned_unit_id text,
  simulated_dispatch boolean not null default true,
  user_message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sos_events_owner_idx on public.sos_events(owner_id);
create index if not exists sos_events_status_idx on public.sos_events(status);
alter table public.sos_events enable row level security;

-- ---------------------------------------------------------------------------
-- Patrol units + tasks
-- ---------------------------------------------------------------------------
create table if not exists public.patrol_units (
  id text primary key,
  name text not null,
  district text not null default '',
  member_user_id text not null,
  availability text not null check (availability in ('available', 'assigned', 'unavailable')),
  simulated boolean not null default true,
  location_status text not null default 'unavailable',
  location_note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.patrol_units enable row level security;

insert into public.patrol_units (id, name, district, member_user_id, availability, simulated, location_status, location_note)
values (
  'unit-demo-kalaburagi',
  'Demo patrol unit',
  'Kalaburagi',
  'u-patrol',
  'available',
  true,
  'unavailable',
  'Simulated unit for the presentation. No live GPS position is stored.'
) on conflict (id) do nothing;

create table if not exists public.patrol_tasks (
  id text primary key,
  type text not null,
  status text not null,
  unit_id text references public.patrol_units(id) on delete set null,
  district text,
  latitude double precision,
  longitude double precision,
  instruction text not null default '',
  sos_id text references public.sos_events(id) on delete set null,
  report_id text references public.incidents(id) on delete set null,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists patrol_tasks_unit_idx on public.patrol_tasks(unit_id);
create index if not exists patrol_tasks_status_idx on public.patrol_tasks(status);
alter table public.patrol_tasks enable row level security;

-- ---------------------------------------------------------------------------
-- Infrastructure (streetlights)
-- ---------------------------------------------------------------------------
create table if not exists public.infrastructure_reports (
  id text primary key,
  owner_id text not null,
  fault text not null,
  description text not null default '',
  location jsonb not null default '{}'::jsonb,
  status text not null,
  rejection_reason text,
  simulated_referral boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists infrastructure_owner_idx on public.infrastructure_reports(owner_id);
alter table public.infrastructure_reports enable row level security;

-- ---------------------------------------------------------------------------
-- Notices, messages, subscriptions, audit, analysis
-- ---------------------------------------------------------------------------
create table if not exists public.notices (
  id text primary key,
  user_id text not null,
  title text not null,
  body text not null,
  delivery text not null default 'in_app_only',
  status text not null default 'delivered',
  kind text not null default 'general',
  event_key text not null,
  related_id text,
  created_at timestamptz not null default now(),
  read boolean not null default false,
  read_at timestamptz
);
create unique index if not exists notices_user_event_uidx on public.notices(user_id, event_key);
create index if not exists notices_user_idx on public.notices(user_id, created_at desc);
alter table public.notices enable row level security;

create table if not exists public.case_messages (
  id text primary key,
  report_id text not null references public.incidents(id) on delete cascade,
  sender_id text not null,
  sender_role text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_by jsonb not null default '[]'::jsonb
);
create index if not exists case_messages_report_idx on public.case_messages(report_id, created_at);
alter table public.case_messages enable row level security;

create table if not exists public.risk_subscriptions (
  id text primary key,
  user_id text not null,
  area text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists risk_subs_user_area_uidx on public.risk_subscriptions(user_id, lower(area));
alter table public.risk_subscriptions enable row level security;

create table if not exists public.audit_events (
  id text primary key,
  at timestamptz not null default now(),
  actor_id text not null,
  action text not null,
  target text not null,
  detail text not null default ''
);
create index if not exists audit_events_at_idx on public.audit_events(at desc);
alter table public.audit_events enable row level security;

create table if not exists public.analysis_runs (
  id text primary key,
  status text not null check (status in ('requested', 'running', 'completed', 'failed')),
  started_at timestamptz,
  finished_at timestamptz,
  input_count integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.analysis_runs enable row level security;

create table if not exists public.risk_alerts (
  id text primary key,
  hotspot_id text,
  area text not null,
  public_text text not null,
  status text not null check (status in ('draft', 'approved', 'published', 'retracted')),
  approved_by text,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.risk_alerts enable row level security;

create table if not exists public.client_idempotency_keys (
  key text primary key,
  created_at timestamptz not null default now()
);
alter table public.client_idempotency_keys enable row level security;

create table if not exists public.suraksha_counters (
  name text primary key,
  value bigint not null default 1
);
insert into public.suraksha_counters (name, value) values ('seq', 1) on conflict do nothing;
alter table public.suraksha_counters enable row level security;

create or replace function public.next_suraksha_id(p_prefix text)
returns text language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  update public.suraksha_counters set value = value + 1 where name = 'seq' returning value - 1 into v;
  if v is null then
    insert into public.suraksha_counters(name, value) values ('seq', 2) returning 1 into v;
  end if;
  return p_prefix || '-' || lpad(v::text, 4, '0');
end;
$$;
revoke all on function public.next_suraksha_id(text) from public, anon, authenticated;
grant execute on function public.next_suraksha_id(text) to service_role;

-- ---------------------------------------------------------------------------
-- RLS: authenticated users read own citizen rows; service role bypasses RLS.
-- Server API uses service role for authority workflows.
-- ---------------------------------------------------------------------------
create policy "citizen read own incidents" on public.incidents
  for select to authenticated using (owner_id = auth.uid()::text);
create policy "citizen insert own incidents" on public.incidents
  for insert to authenticated with check (owner_id = auth.uid()::text);

create policy "citizen read own sos" on public.sos_events
  for select to authenticated using (owner_id = auth.uid()::text);
create policy "citizen insert own sos" on public.sos_events
  for insert to authenticated with check (owner_id = auth.uid()::text);

create policy "citizen read own lights" on public.infrastructure_reports
  for select to authenticated using (owner_id = auth.uid()::text);
create policy "citizen insert own lights" on public.infrastructure_reports
  for insert to authenticated with check (owner_id = auth.uid()::text);

create policy "citizen read own notices" on public.notices
  for select to authenticated using (user_id = auth.uid()::text);
create policy "citizen update own notices" on public.notices
  for update to authenticated using (user_id = auth.uid()::text);

create policy "citizen read own risk subs" on public.risk_subscriptions
  for select to authenticated using (user_id = auth.uid()::text);
create policy "citizen write own risk subs" on public.risk_subscriptions
  for all to authenticated using (user_id = auth.uid()::text) with check (user_id = auth.uid()::text);

create policy "officer read own shifts" on public.officer_shifts
  for select to authenticated using (user_id = auth.uid());
create policy "officer write own shifts" on public.officer_shifts
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Realtime publication
alter publication supabase_realtime add table public.incidents;
alter publication supabase_realtime add table public.sos_events;
alter publication supabase_realtime add table public.patrol_tasks;
alter publication supabase_realtime add table public.notices;
alter publication supabase_realtime add table public.infrastructure_reports;
alter publication supabase_realtime add table public.officer_shifts;
