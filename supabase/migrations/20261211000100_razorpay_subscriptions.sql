-- Razorpay billing records. Server-only writes; clients can only read their own subscription.
create extension if not exists pgcrypto;

alter table public.subscriptions
  drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions
  add constraint subscriptions_plan_check check (plan in ('free','basic','pro','ultra'));

alter table public.subscriptions
  add column if not exists trial_ends_at timestamptz,
  add column if not exists razorpay_payment_id text,
  add column if not exists last_razorpay_event_id text;

create table if not exists public.razorpay_webhook_events (
  id bigint generated always as identity primary key,
  event_id text not null unique,
  event_type text not null,
  received_at timestamptz not null default now()
);
alter table public.razorpay_webhook_events enable row level security;
-- No client policies: only the server service-role client may write/read webhook receipts.
