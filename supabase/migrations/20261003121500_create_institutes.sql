-- Institutes table (supports all-institute plans + unit-level plans)
create table public.institutes (
  id uuid primary key default gen_random_uuid(),

  -- Name of the institute
  name text not null,

  -- Type of institute:
  -- school -> Nursery to 10
  -- college -> +2
  -- university -> Bachelor's, Master's, etc.
  type text not null
    check (
      type in (
        'school',
        'college',
        'university'
      )
    ),

  -- Short institution code (unique identifier)
  code text not null unique,

  -- Address of the institute
  address text,

  -- Manually entered affiliated university.
  affiliated_university text not null,

  -- Subscription / membership scope & standing
  plan_scope text not null default 'unit'
    check (plan_scope in ('institute', 'unit')),
  membership_status text
    check (membership_status in ('trial', 'active', 'grace', 'expired', 'suspended')),
  membership_expires_at timestamptz,

  -- Sync metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,

  check (
    (
      plan_scope = 'institute'
      and membership_status in ('trial', 'active', 'grace', 'expired', 'suspended')
    )
    or
    (
      plan_scope = 'unit'
      and membership_status is null
      and membership_expires_at is null
    )
  )
);