# XELVYQ AI

A premium, mobile-responsive AI workspace built with Next.js and the Gemini API.

## MVP included
- Responsive chat interface
- New conversations and conversation switching during the current page session
- Server-side Gemini API integration; the API key is not exposed to browser code
- Mobile-first dark interface

## Run locally
1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add your Gemini API key to `GEMINI_API_KEY`.
5. Run `npm run dev` and open http://localhost:3000.

## Deploy
Import this repository into a Next.js-compatible hosting provider and add `GEMINI_API_KEY` as a server-side environment variable. Optionally set `GEMINI_MODEL` to a model available to your API account. Never commit real API keys.

## Current limitations
This application uses a third-party model API; it is not a foundation model of its own. Provider quotas, model availability and pricing can change. Chat history is saved in browser local storage by default; Temporary mode skips local history saving for new chats. The app sends prompts and uploaded files to Google Gemini for processing. Provider-side handling depends on the Google Cloud project's service classification and applicable terms. The model picker is a UI placeholder until multiple providers are connected.

## Roadmap
Persistent accounts and history, streaming responses, real model/provider selection, web research with citations, file and image understanding, usage controls and billing.


## Privacy notes
- The Privacy & Data Policy is available at `/privacy`.
- Users can enable Temporary mode or clear browser-local chat history from the sidebar.
- Temporary mode does not prevent the AI provider or hosting platform from processing request data.
- This preview does not provide end-to-end encryption, account-based deletion, guaranteed zero data retention, or an independent security audit.
- Before a public launch, verify the AI provider's current terms, billing/service classification, age and audience restrictions, data retention, and applicable privacy-law obligations.
