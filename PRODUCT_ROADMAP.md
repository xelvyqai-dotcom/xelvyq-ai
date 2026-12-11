# XELVYQ AI — Global Product Roadmap

**Mission:** Build a world-class AI creative and video platform, starting with an exceptional idea-to-film workflow.  
**Product principle:** Make the core journey reliable before expanding the feature list.  
**Planning window:** 11 December 2026 – 9 June 2027. Dates are targets, not guarantees.

## Executive product strategy

XELVYQ AI should help a creator move from a rough idea to a finished, shareable creative project in one coherent workspace:

1. Describe an idea.
2. Use AI Director to shape the concept, script, storyboard and shot plan.
3. Generate image, video and audio assets with clear provider, cost and status information.
4. Assemble and refine the result in Film Editor.
5. Export, save and share the project.

The first defensible advantage is the quality and continuity of this workflow—not claiming to have the largest model or the most features.

## Current repository baseline (verified 11 December 2026)

The production branch contains a Next.js application and code for:
- AI chat and the main workspace.
- AI Director multi-shot planning.
- Image and video generation API routes using external providers.
- Creative Studio, Film Editor and Viral Challenge Studio.
- Supabase email/password login and callback routes.
- A per-user projects API and a SQL migration with row-level security policies.

Important verification gaps:
- The README still says account registration and cloud-synced history are not implemented. This conflicts with the presence of newer login and project code. Verify the live user journey and then update the README to match observed behavior.
- The projects migration must be confirmed as applied in the actual Supabase project. A migration file in Git does not prove it ran.
- Supabase production environment variables, auth email settings and redirect URLs must be checked without exposing secrets.
- Paid image/video generation, provider callbacks/status polling, cost limits and failure recovery must be tested with controlled low-cost test cases before being advertised as production-ready.
- Editor import/edit/export must be tested on real mobile and desktop browsers. Browser export capabilities vary by device and codec.
- Recent production runtime error logs could not be queried over 24 hours on the current Vercel Hobby retention window. A 30-minute error/fatal query returned no matching logs; this is not proof of zero errors.

## Release gates

No feature is marked launch-ready until all relevant gates pass:

1. **User journey:** a new user can discover the product, sign up (if offered), sign in, create something, save it, reopen it and delete it.
2. **Reliability:** core workflows pass repeatable desktop and mobile tests; errors are visible and recoverable.
3. **Security:** authentication is verified server-side; ownership is enforced in database policies and APIs; secrets stay server-side; rate limits are shared across serverless instances.
4. **Cost controls:** each generation has a known provider, model, expected cost, user-visible usage limit and safe failure behavior.
5. **Privacy:** explain what data is stored, which providers process prompts/uploads, retention, deletion and account controls. Do not claim zero retention or end-to-end encryption unless independently verified.
6. **Supportability:** monitor latency, errors, provider failures, queue time, usage and spend; provide a way to report issues.
7. **Truthful marketing:** describe third-party models as integrations; do not imply proprietary foundation models, unlimited generation or untested scale.

## Phase 0 — Production truth and stability (11–25 December 2026)

**Outcome:** a verified baseline and a prioritized bug list.

- Test homepage, chat, login/signup, auth callback, project library and sign-out.
- Confirm Supabase URL/key configuration by presence only; never print secret values.
- Confirm the project migration is applied; verify row-level security using two test accounts.
- Test project create/list/delete and unauthorized access behavior.
- Test image/video generation end-to-end with controlled spend; verify provider status, output retrieval and failure paths.
- Test editor import, trim, reorder, preview and export on iOS Safari, Android Chrome and desktop Chrome.
- Review API origin checks, payload limits, rate limiting, IP/user quotas and provider key exposure.
- Correct the README and public feature descriptions only after tests establish the real state.
- Fix P0 issues before shipping additional features.

**Exit criteria:** no known critical security or data-isolation defect; signup and project storage claims match reality; one end-to-end creative journey passes on mobile and desktop.

## Phase 1 — AI Director as the hero workflow (26 December 2026–31 January 2027)

**Outcome:** a creator can reliably turn an idea into a production-ready film plan.

- Refine brief intake: purpose, audience, format, duration, tone and reference material.
- Produce editable logline, script, scene list, shot list and visual direction.
- Add continuity controls for characters, locations, wardrobe, props and style.
- Allow scene-level regeneration without losing the rest of the plan.
- Add prompt previews, model/provider labels and generation estimates before paid actions.
- Save and reopen Director projects.
- Evaluate outputs with a repeatable rubric: coherence, continuity, prompt usefulness, controllability and time-to-first-result.

**Exit criteria:** at least 20 structured internal/user tests; most test users can complete a film plan without founder intervention; project save/reopen works.

## Phase 2 — Reliable generation and assembly (1 February–10 March 2027)

**Outcome:** a complete short film workflow, not just disconnected generation buttons.

- Connect Director scene plans to image/video generation jobs.
- Use a job state model: queued, processing, succeeded, failed, cancelled.
- Persist job metadata and output references; never rely only on transient browser state.
- Add retries with idempotency, provider timeouts, graceful cancellation and clear failure messages.
- Assemble generated clips in scene order in Film Editor.
- Improve audio mix, voiceover, subtitles, aspect ratios and export compatibility.
- Add project autosave/version snapshots where safe.
- Introduce per-user quotas and explicit spend confirmation for paid generation.

**Exit criteria:** a user can generate a short sequence, assemble it, save it and export a playable result; failed jobs do not silently charge/retry without control.

## Phase 3 — Creative workspace quality (11 March–10 April 2027)

**Outcome:** a polished and useful creator workspace.

- Improve image creation and reference-image workflows.
- Add reusable templates for social clips, product films and explainers.
- Improve editing controls, accessibility, empty states, onboarding and mobile layout.
- Add safe project sharing and remix links with clear privacy controls.
- Add consent-based creator showcases; provide reporting and moderation before public feeds.
- Instrument onboarding and product analytics with data minimization.

**Exit criteria:** measurable improvement in first successful creation, repeat use and creator satisfaction.

## Phase 4 — Global readiness (11 April–9 June 2027)

**Outcome:** sustainable international availability.

- Review global payment availability, tax obligations, pricing and currency display.
- Publish transparent plan limits and generation costs.
- Add business/team workflows only after individual creator retention is healthy.
- Localize the highest-impact onboarding and help content based on user demand.
- Establish support, incident response, privacy request and abuse-report workflows.
- Load-test in stages against actual hosting and provider quotas; do not publish capacity claims beyond tested levels.
- Evaluate proprietary model opportunities only where usage data shows a differentiated, economically justified capability.

**Exit criteria:** paid usage has positive contribution margin, support and privacy processes work, and capacity has been tested at the intended launch level.

## Product scorecard

Review weekly:
- Activation: percentage of new users who complete a first creation.
- Time to first successful creation.
- D1 and D7 returning-user rates.
- Weekly active creators.
- Projects created and successfully exported.
- Generation success/failure rate and p50/p95 completion time.
- Support issues per 100 active users.
- Cost per successful creation and contribution margin.
- Paid conversion, churn and refunds when paid plans launch.

Do not optimize registrations alone. Retention and successful creation are stronger evidence of product value.

## Growth alignment

The existing organic growth target remains **1,000 registered users by 11 April 2027**, an ambitious target rather than a forecast. Use demos of real, tested workflows; publish 3–4 quality short-form videos weekly; invite creators to try the product; and ask permission before featuring their work. Never buy users, fabricate testimonials or promise invitations to industry events.

## Commercial principles

- Keep a useful free entry point, but cap expensive generations transparently.
- Use subscriptions for predictable recurring value and usage-based credits for expensive compute.
- Track provider cost per successful output, not just per API request.
- Avoid unlimited-generation promises until economics support them.
- Maintain provider portability and clear disclosure; third-party API access is not proprietary model ownership.
- Reinvest in proprietary technology only when it improves quality, cost, latency, control or defensibility enough to justify the investment.

## Immediate action list

1. Verify the live auth and project-library journey.
2. Confirm the Supabase migration and RLS policies in production.
3. Test one low-cost image generation and one low-cost video generation end-to-end.
4. Test Film Editor import/edit/export on iOS and desktop.
5. Complete an API and privacy review.
6. Fix all P0 defects and update the README based on evidence.
7. Only then expand the AI Director-to-generation-to-editor pipeline.

**Decision rule:** reliability, user value, security and unit economics outrank feature count.
