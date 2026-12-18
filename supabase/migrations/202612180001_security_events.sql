-- XELVYQ AI security event ledger. No customer prompts, messages, uploads or voice content.
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  event_type text not null,
  severity text not null check (severity in ('info','warning','high','critical')),
  summary text not null,
  host text,
  path text,
  status_code integer,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists security_events_created_at_idx on public.security_events (created_at desc);
create index if not exists security_events_severity_created_at_idx on public.security_events (severity, created_at desc);
alter table public.security_events enable row level security;
-- Intentionally no anon/authenticated policies. Only server-side service-role code may read/write.
