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

## Security and privacy
- API keys are kept server-side.
- The chat API applies origin, request-size, file-type and best-effort per-instance rate checks.
- The rate limiter is not shared across serverless instances; use a distributed limiter and abuse monitoring before scaling.
- The app does not currently provide cloud-synced history, account-based deletion, end-to-end encryption or a verified zero-retention guarantee.
- Uploaded files and prompts are sent to the configured AI provider for processing. Provider-side handling depends on the provider's service classification and applicable terms.
- This preview has not been independently security-audited.

Before a public commercial launch, verify the AI provider's current terms, billing/service classification, age and audience restrictions, data retention, and applicable privacy-law obligations.

## Google sign-in setup
The app requires Google OAuth before chat is available. In Google Cloud Console, configure an OAuth consent screen and create a Web application OAuth client. Add the exact authorized redirect URI `https://xelvyqai.live/api/auth/callback/google` (and your local callback URI for development). In your hosting provider's server-side environment variables, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL` and a long random `NEXTAUTH_SECRET`, in addition to the AI provider key. Never commit these values. Until those authentication variables are configured and a deployment is completed, Google sign-in cannot complete.
