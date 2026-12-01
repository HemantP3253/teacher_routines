create table public.institute_signatures (
  id uuid primary key default gen_random_uuid(),

  -- Institute & optional user link
  institute_id uuid not null
    references public.institutes(id)
    on delete cascade,
  admin_id uuid
    references public.profiles(id)
    on delete set null,

  -- Signer display details (what renders on the PDF)
  name text not null,
  role text not null, -- e.g. 'Principal', 'Academic Coordinator', 'HOD'
  program_id text, -- affiliated program

  -- Storage path (not a raw expiring signed URL)
  signature_path text not null,

  -- Ordering / active state
  is_active boolean not null default true,
  display_order int4 not null default 0,

  -- Sync & audit metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index institute_signatures_institute_idx
  on public.institute_signatures (institute_id, display_order)
  where deleted_at is null and is_active = true;