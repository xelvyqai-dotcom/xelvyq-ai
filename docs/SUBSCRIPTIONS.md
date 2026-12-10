# XELVYQ AI subscriptions and feature rollout

## Proposed plan catalogue
- Free: INR 0/month
- XELVYQ Plus: INR 499/month or INR 4,990/year
- XELVYQ Pro: INR 1,499/month or INR 14,990/year

These are proposed launch prices, not a live offer. Final quotas and prices must be set after measuring provider costs, storage, abuse and payment fees.

## Proposed feature entitlements

| Capability | Free | Plus | Pro |
|---|---|---|---|
| General AI chat | Basic allowance | Higher allowance | Highest allowance |
| Coding and prompt assistance | Basic questions | Code generation, debugging and explanations | Advanced project planning, refactoring and code review workflows |
| File/document analysis | Basic supported uploads | Expanded document analysis and larger allowances | Advanced data/document analysis |
| Web research | Limited | Expanded | Highest allowance |
| Image generation | Not included initially | Monthly generation credits | Higher monthly credits |
| Logo/brand studio | Not included initially | Logo and brand-concept credits | Higher credits and expanded brand workflows |
| Priority | Standard | Priority | Highest eligible priority |

The coding assistant currently uses the general chat model; dedicated coding workflows and plan-based quotas still need implementation. Image generation and logo generation are not implemented in the current application and require a suitable image-generation provider/API, output handling, moderation, usage metering and storage policy. Do not describe these as live or unlock them until those systems pass end-to-end tests.

## Current implementation status
- `/pricing` displays proposed monthly/yearly plan choices and the proposed capability matrix.
- The chat header links to `/pricing`.
- Current chat supports general AI responses, supported image/document uploads, and optional Google Search research.
- There is no account authentication, persistent subscription database, usage metering, server-side entitlement enforcement, image-generation endpoint or logo-generation workflow.
- Selecting a paid plan on the page does not create a subscription, take payment or unlock features.

## Required before accepting money or unlocking paid tools
1. Add supported authentication and verified user identity.
2. Add a persistent database for users, subscriptions, provider IDs, billing period, status, entitlements and usage counters.
3. Create Razorpay Plans in the merchant account and store plan IDs in server-only environment variables.
4. Implement server-side checkout creation; never trust a client-supplied price, plan or payment status.
5. Verify Razorpay webhook signatures against the raw request body and webhook secret; process events idempotently. Activate or change entitlements only from verified provider events and confirmed subscription state.
6. Implement subscription reconciliation, failed-payment/grace-period rules, cancellations, renewals, refunds and customer self-service.
7. Enforce entitlements and quotas on every server endpoint, including chat, research, image generation and logo generation.
8. Integrate and test an image-generation provider. Add prompt validation, content safety, rate limits, cost limits, secure output storage and deletion controls.
9. Implement logo/brand workflows with clear disclosure that generated concepts need trademark/design clearance before commercial use.
10. Add audit logs, abuse controls, privacy disclosures, tax/invoice handling and test-mode end-to-end tests.

## Server-only environment configuration
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- Authentication and database credentials
- Razorpay plan IDs for each tier and billing interval
- Image-generation provider credentials, if/when selected

Never commit secrets or expose them in browser code. Test the subscription lifecycle using Razorpay test keys before switching to live mode. Razorpay requires creating a plan, creating a subscription, completing checkout authorization and verifying the payment response; subscription lifecycle events should be reconciled from signed webhooks. See the official [Subscriptions API](https://razorpay.com/docs/api/payments/subscriptions/) and [subscription webhook events](https://razorpay.com/docs/webhooks/subscriptions/).


## Supabase account foundation added to this branch
- Next.js 15 cookie-based Supabase SSR clients are in `lib/supabase/client.ts` and `lib/supabase/server.ts`.
- `middleware.ts` refreshes/verifies sessions when Supabase public configuration is present. It deliberately leaves the current public chat usable while credentials are absent.
- `/login` provides email/password sign-up and sign-in. Configure email confirmation and the callback URL in Supabase Auth settings.
- `/auth/callback` exchanges the PKCE code for a cookie-backed session.
- `/api/account` returns the authenticated account and its subscription row with no-store caching.
- `supabase/migrations/20261209000100_xelvyq_accounts_billing.sql` creates profiles, subscriptions, usage events and generated asset metadata with RLS. Clients can read only their own records; subscription and usage writes are intentionally reserved for trusted server-side billing logic.

## Owner setup required to connect a real Supabase project
1. Create a Supabase project in the owner's Supabase account. The code changes alone cannot create or own a hosted project.
2. In Supabase SQL Editor, run the migration file above.
3. In Supabase Authentication > URL Configuration, set the Site URL to the production domain and add the production callback URL `https://xelvyq-ai.vercel.app/auth/callback` plus the relevant Vercel preview callback URLs.
4. In Vercel project Environment Variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = the project's publishable key
5. Redeploy after adding variables. Test sign-up, email confirmation, sign-in, session refresh and `/api/account` before announcing accounts as live.
6. Keep any Supabase secret/service-role key server-only. Never add it to a `NEXT_PUBLIC_*` variable, browser code, GitHub or chat.

The hosted Supabase project is not yet connected: this repository does not contain the owner's Supabase project URL or publishable key, and no one should invent those values. Until the owner completes steps 1–5, sign-in shows an unconfigured error and the existing public chat remains available.
