-- XELVYQ AI Founder Knowledge Vault
-- Apply this migration in the Supabase SQL editor before using cloud storage.
create table if not exists public.founder_knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null default 'General' check (char_length(category) <= 60),
  content text not null default '' check (char_length(content) <= 50000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Also repair the default if this table was created by an earlier migration version.
alter table public.founder_knowledge_documents
  alter column owner_id set default auth.uid();

create index if not exists founder_knowledge_documents_owner_updated_idx
  on public.founder_knowledge_documents (owner_id, updated_at desc);
alter table public.founder_knowledge_documents enable row level security;
drop policy if exists "Founder can read own knowledge documents" on public.founder_knowledge_documents;
create policy "Founder can read own knowledge documents"
  on public.founder_knowledge_documents for select to authenticated
  using (auth.uid() = owner_id);
drop policy if exists "Founder can create own knowledge documents" on public.founder_knowledge_documents;
create policy "Founder can create own knowledge documents"
  on public.founder_knowledge_documents for insert to authenticated
  with check (auth.uid() = owner_id);
drop policy if exists "Founder can update own knowledge documents" on public.founder_knowledge_documents;
create policy "Founder can update own knowledge documents"
  on public.founder_knowledge_documents for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Founder can delete own knowledge documents" on public.founder_knowledge_documents;
create policy "Founder can delete own knowledge documents"
  on public.founder_knowledge_documents for delete to authenticated
  using (auth.uid() = owner_id);
