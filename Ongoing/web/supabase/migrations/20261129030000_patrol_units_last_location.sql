-- Patrol unit last-known position for nearest-SOS (depot seed or duty GPS).
alter table public.patrol_units
  add column if not exists last_latitude double precision,
  add column if not exists last_longitude double precision,
  add column if not exists last_location_at timestamptz;

update public.patrol_units
set
  last_latitude = 17.3297,
  last_longitude = 76.8343,
  last_location_at = now(),
  location_status = 'depot',
  location_note = 'Demo depot at Kalaburagi district centroid. Updated when patrol starts duty.'
where id = 'unit-demo-kalaburagi'
  and last_latitude is null;
