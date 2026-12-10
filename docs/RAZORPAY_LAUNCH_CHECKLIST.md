# XELVYQ AI — Razorpay launch checklist

## Implemented in this branch
- Authenticated server-side Razorpay subscription creation.
- Basic plan uses the existing live plan ID environment variable and schedules the first recurring cycle seven days after authorisation.
- Pro and Ultra use separate plan ID environment variables; checkout stays unavailable until their real plan IDs are configured.
- Server-side HMAC verification of the Checkout subscription response.
- Server-side subscription retrieval before recording the checkout result.
- Raw-body webhook HMAC verification and duplicate event protection.
- Subscription lifecycle updates for authenticated, activated, charged, pending, halted, cancelled and completed events.
- Supabase service-role writes; no browser-side writes to billing tables.
- Pricing page connected to Razorpay Checkout.

## Required Supabase setup
1. Run `supabase/migrations/20261209000100_xelvyq_accounts_billing.sql` (account foundation) and `supabase/migrations/20261211000100_razorpay_subscriptions.sql` (Razorpay billing) in the Supabase SQL Editor.
2. Existing Supabase auth users receive a free subscription row from the account migration trigger. The billing API can also create/update the subscription row after the user signs in.
3. The existing project has `NEXT_PUBLIC_SUPABASE_ANON_KEY`; the app now supports that name as well as `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Never expose it to the browser.

## Required Razorpay configuration
Production already has the Basic plan ID and live key credentials configured in Vercel. Do not paste credentials into source code.
- `RAZORPAY_BASIC_PLAN_ID` — existing Basic ₹299/month plan.
- `RAZORPAY_PRO_PLAN_ID` — create or retrieve the actual Pro ₹499/month Plan ID.
- `RAZORPAY_ULTRA_PLAN_ID` — create or retrieve the actual Ultra ₹999/month Plan ID.
- `RAZORPAY_WEBHOOK_SECRET` — create a webhook secret in Razorpay Dashboard and add the exact same secret as a Vercel Production environment variable.

Configure the Razorpay webhook URL as `https://www.xelvyqai.live/api/billing/webhook` and subscribe to at least:
- `subscription.authenticated`
- `subscription.activated`
- `subscription.charged`
- `subscription.pending`
- `subscription.halted`
- `subscription.cancelled`
- `subscription.completed`
- `subscription.paused`
- `subscription.resumed`

## Trial disclosure
Basic creates a subscription with `start_at` seven days in the future. Razorpay may still require a mandate/authorisation step when the customer checks out. The customer must see the trial end date and recurring amount before confirming. Confirm the exact authorisation experience and payment methods in Razorpay test mode before enabling live promotion.

## Launch gate
Do not merge to production until:
- Both Supabase migrations have been applied.
- Sign-up, email confirmation and sign-in work on the production domain.
- Razorpay webhook is configured and signature verification succeeds.
- Basic checkout is tested end-to-end using a Razorpay test plan/key pair in Preview.
- Pro and Ultra plan IDs are configured and tested.
- Subscription activation, renewal, failed payment, cancellation and duplicate webhook handling are verified.
- Production live-mode charge is explicitly approved by the owner.

The branch intentionally does not enable paid checkout in production by itself. This prevents unverified live charges or paid access without a matching database record.
