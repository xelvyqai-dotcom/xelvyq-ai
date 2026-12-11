# XELVYQ AI

**Official website: https://xelvyqai.live**

XELVYQ AI is an AI-powered workspace for ideas, research, writing and building.

## Included
- Responsive chat interface with conversation history stored in this browser
- Server-side AI provider integration; API keys are not exposed to browser code
- Streaming assistant responses
- Google Search grounding enabled when supported by the configured Gemini model and API project
- Live weather lookup and short-range forecast using Open-Meteo (no API key required); asks for a city when the user does not specify one
- Image and document uploads (PNG, JPEG, WebP, HEIC/HEIF, PDF, TXT, MD, CSV and JSON)
- Camera capture, scan/capture picker, voice input and spoken replies where the browser supports them
- Temporary mode that skips saving new chats to browser local storage
- One-tap sharing of assistant responses through the device share sheet, with a clipboard fallback
- Invite sharing for the XELVYQ AI website
- Privacy policy and production health endpoint

## Run locally
1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add your AI provider key to the appropriate server-side environment variable.
5. Run `npm run dev` and open http://localhost:3000.

## Deploy
Import this repository into a Next.js-compatible hosting provider and add the required AI provider credentials as server-side environment variables. Never commit real API keys.

## Current limitations
This application uses third-party model APIs; it is not a foundation model of its own. Provider quotas, model availability and pricing can change. Chat history is stored in browser local storage by default; Temporary mode skips local history saving for new chats but does not prevent provider-side processing. Voice and camera features depend on browser support and permissions. The scan control opens the device capture/file picker; it is not a dedicated document OCR and edge-correction scanner.

## Scaling and production capacity

The app is a stateless Next.js chat API that can run on horizontally scaled serverless functions, but the model-provider quotas and shared infrastructure—not the chat UI—set the practical concurrency ceiling. Do not advertise a million-user or million-simultaneous-request capacity until it has been load-tested against the actual hosting plan, provider quotas, and budget.

### Required before a high-traffic launch

1. Provision an Upstash Redis database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to the Vercel Production environment. Redeploy after adding them. This enables a shared atomic per-IP rate limiter across function instances.
2. Confirm Vercel Fluid Compute is enabled for the project and review the plan's concurrency, execution, region, and spend limits.
3. Confirm Gemini and Claude provider quotas, rate limits, regional availability, and billing capacity. A second provider is fallback capacity, not a guarantee of unlimited throughput.
4. Add dashboards and alerts for request rate, active streams, p50/p95/p99 latency, 429/5xx responses, provider errors, token usage, and spend.
5. Run staged load tests (for example 10, 50, 100, then 500+ concurrent streaming sessions) and increase only after checking provider throttling, Redis latency, function concurrency and cost. A successful test at one load level is not a promise of the same capacity at a larger level.
6. Before very large launches, introduce a durable queue/admission-control layer for burst smoothing, per-user quotas after account support is built, and a provider gateway with explicit fallback/circuit-breaker policies.

The current API is synchronous streaming: every active answer holds a function execution and consumes provider capacity until the stream ends. A queue can smooth bursts, but it cannot create model-provider capacity; queue wait times and user-visible limits must be explicit.

## Security and privacy
- API keys are kept server-side.
- The chat API applies origin, request-size, file-type and rate-limit checks.
- When `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured, rate limits use an atomic Redis Lua script shared across serverless instances. If Redis is configured but unavailable, chat requests fail closed with a temporary 503 instead of silently dropping protection.
- Without those Redis credentials, local development falls back to a per-instance in-memory limiter. That fallback is not suitable for multi-instance production traffic.
- The app does not currently provide cloud-synced history, account-based deletion, end-to-end encryption or a verified zero-retention guarantee.
- Uploaded files and prompts are sent to the configured AI provider for processing. Provider-side handling depends on the provider's service classification and applicable terms.
- This preview has not been independently security-audited.

Before a public commercial launch, verify the AI provider's current terms, billing/service classification, age and audience restrictions, data retention, and applicable privacy-law obligations.

## Authentication status

The current workspace supports guest use without Google sign-in. Account registration, cloud-synced history, and referral rewards are not implemented yet. Do not advertise invite rewards or account-based referral tracking until those systems are built, secured, and tested.

## Sharing and organic discovery

Users can share an assistant response with a XELVYQ AI attribution link or invite others to the website. Sharing uses the native device share sheet where available and falls back to copying text or the site URL. Shared responses are copied/shared as text; this does not create a public, hosted conversation page.


## Creative Studio (video-first preview)

The Creative Studio lives at `/studio` and adds a dedicated text-to-video workspace alongside the existing chat. The first milestone includes prompt composition, portrait/landscape/square formats, short duration presets, job status polling, and an in-page video preview.

Live rendering is intentionally disabled by default. To enable it, configure `STUDIO_GENERATION_ENABLED=true`, `REPLICATE_API_TOKEN`, `REPLICATE_VIDEO_MODEL`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` in the hosting provider. Select a Replicate model whose input schema accepts `prompt`, `aspect_ratio`, and `duration`; model schemas vary. The endpoint fails closed unless shared Upstash rate limiting and provider credentials are present, and limits generation to three requests per network per hour. Review provider pricing and model terms before enabling paid generations.

The current workspace is a first video-generation milestone, not a claim that all image, audio, character-consistency, editing, or storyboard features are complete.
