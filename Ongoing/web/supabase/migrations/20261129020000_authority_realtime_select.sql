-- Authority SELECT policies so authenticated officers receive Realtime postgres_changes.
create or replace function public.is_authority_role()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role::text in ('supervisor','reviewer','patrol','municipal','admin')
  );
$$;

create policy "authority read incidents" on public.incidents
  for select to authenticated using (public.is_authority_role());
create policy "authority read sos" on public.sos_events
  for select to authenticated using (public.is_authority_role());
create policy "authority read tasks" on public.patrol_tasks
  for select to authenticated using (public.is_authority_role());
create policy "authority read units" on public.patrol_units
  for select to authenticated using (public.is_authority_role());
create policy "authority read lights" on public.infrastructure_reports
  for select to authenticated using (public.is_authority_role());
create policy "authority read audit" on public.audit_events
  for select to authenticated using (public.is_authority_role());
