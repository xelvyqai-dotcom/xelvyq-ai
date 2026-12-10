-- XELVYQ AI account, subscription and usage foundation.
-- Run in the Supabase SQL Editor or with the Supabase CLI.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','plus','pro')),
  status text not null default 'inactive' check (status in ('inactive','created','authenticated','active','pending','halted','cancelled','completed','expired')),
  billing_period text check (billing_period in ('monthly','yearly')),
  provider text check (provider in ('razorpay')),
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('chat','research','image_generation','logo_generation','document_analysis','data_analysis')),
  quantity integer not null default 1 check (quantity > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_feature_date_idx
  on public.usage_events(user_id, feature, created_at desc);

create table if not exists public.generated_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  asset_type text not null check (asset_type in ('image','logo','document')),
  storage_path text not null,
  prompt text,
  created_at timestamptz not null default now()
);

create index if not exists generated_assets_user_created_idx
  on public.generated_assets(user_id, created_at desc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'inactive')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_xelvyq on auth.users;
create trigger on_auth_user_created_xelvyq
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_events enable row level security;
alter table public.generated_assets enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can view own subscription" on public.subscriptions;
create policy "Users can view own subscription"
  on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own usage" on public.usage_events;
create policy "Users can view own usage"
  on public.usage_events for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own generated assets" on public.generated_assets;
create policy "Users can view own generated assets"
  on public.generated_assets for select to authenticated
  using ((select auth.uid()) = user_id);

-- Intentionally no client-side INSERT/UPDATE/DELETE policies for subscriptions
-- or usage_events. A trusted server using the service role must write billing
-- state only after validating Razorpay signatures and provider subscription state.
-- Storage objects should use a private bucket and per-user path policies.
