-- Run this migration in the Supabase SQL Editor before enabling paid checkout.
create table if not exists public.xelvyq_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  razorpay_subscription_id text not null unique,
  razorpay_payment_id text,
  plan text not null check (plan in ('pro', 'ultra')),
  status text not null default 'created',
  amount integer not null check (amount > 0),
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists xelvyq_subscriptions_user_status_idx
  on public.xelvyq_subscriptions (user_id, status);
alter table public.xelvyq_subscriptions enable row level security;
drop policy if exists "Users can read their own memberships" on public.xelvyq_subscriptions;
create policy "Users can read their own memberships"
  on public.xelvyq_subscriptions for select to authenticated
  using (auth.uid() = user_id);
-- No client insert/update/delete policies: only trusted server routes and the webhook may write.
