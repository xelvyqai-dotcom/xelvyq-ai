-- Razorpay billing records. Server-only writes; clients can only read their own subscription.
create extension if not exists pgcrypto;

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','basic','pro','ultra')),
  status text not null default 'inactive' check (status in ('inactive','created','authenticated','active','pending','halted','cancelled','completed','expired')),
  billing_period text check (billing_period in ('monthly','yearly')),
  provider text check (provider in ('razorpay')),
  provider_customer_id text,
  provider_subscription_id text unique,
  razorpay_payment_id text,
  trial_ends_at timestamptz,
  last_razorpay_event_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.subscriptions
  drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions
  add constraint subscriptions_plan_check check (plan in ('free','basic','pro','ultra'));

alter table public.subscriptions
  add column if not exists razorpay_payment_id text,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists last_razorpay_event_id text;

alter table public.subscriptions enable row level security;
drop policy if exists "Users can view own subscription" on public.subscriptions;
create policy "Users can view own subscription"
  on public.subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.razorpay_webhook_events (
  id bigint generated always as identity primary key,
  event_id text not null unique,
  event_type text not null,
  received_at timestamptz not null default now()
);
alter table public.razorpay_webhook_events enable row level security;
-- No client policies: only the server service-role client may write/read webhook receipts.
