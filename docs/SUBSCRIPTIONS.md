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
