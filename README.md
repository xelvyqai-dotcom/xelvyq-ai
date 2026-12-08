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
This application uses a third-party model API; it is not a foundation model of its own. Provider quotas, model availability and pricing can change. Chat history currently lives in page memory and is not yet saved to an account or database. The model picker is a UI placeholder until multiple providers are connected.

## Roadmap
Persistent accounts and history, streaming responses, real model/provider selection, web research with citations, file and image understanding, usage controls and billing.
