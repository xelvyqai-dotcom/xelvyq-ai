# XELVYQ AI subscription rollout

## Published plan catalogue (proposal)
- Free: INR 0/month
- XELVYQ Plus: INR 499/month or INR 4,990/year
- XELVYQ Pro: INR 1,499/month or INR 14,990/year

Prices and quotas are launch proposals, not an active commercial offer. Set final quotas only after measuring model-provider costs and abuse patterns.

## Current implementation
- `/pricing` presents monthly/yearly plan choices and a comparison.
- Chat header links to the pricing page.
- The page deliberately does not claim paid access or accept payment. Paid checkout remains unavailable until identity, persistence, payment verification and entitlement enforcement are implemented.

## Required before accepting money
1. Add a supported authentication provider and verified user identity.
2. Add a persistent database for subscriptions, provider customer/subscription IDs, billing period, status and usage counters.
3. Create Razorpay Plans in the merchant account and store their IDs in server-only environment variables. Razorpay documents the create-plan, create-subscription, cancel/update and subscription-link APIs.
4. Implement server-side checkout creation. Never accept a client-supplied price, plan entitlement or payment status as authoritative.
5. Verify Razorpay webhook signatures using the raw request body and webhook secret; make event processing idempotent. Activate or change entitlements only from verified provider events and a confirmed active subscription.
6. Implement subscription status reconciliation, failed-payment/grace-period rules, cancellations, renewals, refunds and customer self-service.
7. Add server-side usage limits to the chat API. The current public chat endpoint has no account identity or plan checks, so hiding buttons in the browser would not protect paid features.
8. Add audit logs, rate/abuse controls, privacy disclosures, tax/invoice handling and test-mode end-to-end tests.

## Environment variables to add only after account setup
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- Database and auth provider credentials (server-side only)
- Razorpay plan IDs for each billing interval and tier

Do not commit credentials or use live keys in preview deployments. Test the full subscription lifecycle with Razorpay test keys first, then request/complete live account activation. See the official [Razorpay Subscriptions API](https://razorpay.com/docs/api/payments/subscriptions/) and [subscription webhooks](https://razorpay.com/docs/webhooks/subscriptions/).
