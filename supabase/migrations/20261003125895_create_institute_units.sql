-- Department / Unit table (for per-department billing & independent activation)
create table public.institute_units (
  id uuid primary key default gen_random_uuid(),

  institute_id uuid not null
    references public.institutes(id)
    on delete cascade,

  name text not null,
  code text,

  membership_status text not null default 'trial'
    check (membership_status in ('trial', 'active', 'grace', 'expired', 'suspended')),
  membership_expires_at timestamptz,

  -- Sync metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index institute_units_institute_idx
  on public.institute_units (institute_id)
  where deleted_at is null;