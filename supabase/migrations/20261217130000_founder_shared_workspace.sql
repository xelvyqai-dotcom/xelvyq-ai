-- XELVYQ AI Founder Shared Workspace
-- Shared, owner-scoped persistence for Founder Portal modules.
-- Apply in Supabase SQL Editor before enabling cloud mode in the workspaces.

create table if not exists public.founder_workspace_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  module text not null check (module in ('mission-control', 'decision-vault', 'financial-command', 'strategic-intelligence', 'security-governance')),
  record_id text not null check (char_length(record_id) between 1 and 120),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, module, record_id)
);

-- Repair defaults when an earlier draft of this table already exists.
alter table public.founder_workspace_records
  alter column owner_id set default auth.uid();

-- Keep the module allowlist in sync when this migration is re-applied to an earlier draft.
alter table public.founder_workspace_records
  drop constraint if exists founder_workspace_records_module_check;
alter table public.founder_workspace_records
  add constraint founder_workspace_records_module_check
  check (module in ('mission-control', 'decision-vault', 'financial-command', 'strategic-intelligence', 'security-governance'));

create index if not exists founder_workspace_records_owner_module_updated_idx
  on public.founder_workspace_records (owner_id, module, updated_at desc);

alter table public.founder_workspace_records enable row level security;

drop policy if exists "Founder can read own workspace records" on public.founder_workspace_records;
create policy "Founder can read own workspace records"
  on public.founder_workspace_records for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Founder can create own workspace records" on public.founder_workspace_records;
create policy "Founder can create own workspace records"
  on public.founder_workspace_records for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Founder can update own workspace records" on public.founder_workspace_records;
create policy "Founder can update own workspace records"
  on public.founder_workspace_records for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Founder can delete own workspace records" on public.founder_workspace_records;
create policy "Founder can delete own workspace records"
  on public.founder_workspace_records for delete to authenticated
  using (auth.uid() = owner_id);
