# LeadPilot Local Implementation Plan

## Delivery principles

- Build tested vertical slices that persist real data and expose complete user workflows.
- Keep local demo providers functionally equivalent to configured external adapters.
- Enforce authentication, consent, pricing, approval, validation, and SSRF policies on the server.
- Update `PROGRESS.md` and make a Git checkpoint after every stable milestone.

## Milestone 1 — Foundation and first working acquisition slice

PRD mapping: 9.1–9.12, 9.21, 10.1–10.4, 11, 12, 13, 14, 17, 18.

- Create the pnpm TypeScript monorepo, shared configuration, storage layout, environment validation, and scripts.
- Model the full domain in Prisma/SQLite and add migrations and deterministic seed data.
- Implement registration, recovery key, login/logout, session cookies, CSRF, expiry, rate limiting, and protected routes.
- Implement onboarding, editable service packages, negotiation defaults, and demo-provider selection.
- Implement campaigns, lead-volume calculations, demo discovery, import, lead list/detail, website checks, lead scoring, audits, outreach drafts and approvals.
- Implement application shell, database-backed dashboard, lead workflow, and CRM stage updates.
- Add unit, API integration, and initial Playwright coverage.

## Milestone 2 — Discovery, data quality, and background automation

PRD mapping: 9.3–9.8, 10.4, 14–16, 18.

- Implement Apify run lifecycle, configurable mapping, dataset import, usage recording, cancellation, and retries.
- Implement manual and mapped CSV imports, provenance, deduplication groups, reversible merges, saved views, bulk actions, and exports.
- Harden website verification with DNS/redirect SSRF controls, bounded responses, classification evidence, and manual correction.
- Implement the SQLite job queue, worker locks/heartbeat, concurrency, retries/backoff, cancellation, schedules, dead-letter state, and job UI/API.
- Route every campaign run through a persistent `CampaignRun` job that starts a fresh Apify Actor, polls it, imports its unique dataset, records raw snapshots, verifies websites, scores leads, generates current-data audits, and publishes database-backed progress.
- Enforce strict demo/live separation and prevent live workflows from returning generated demo data or mock success.

## Milestone 3 — Outreach and unified conversations

PRD mapping: 9.10–9.18, 9.22, 10.6, 12–14, 18.

- Implement versioned, validated AI provider adapters for Ollama, Gemini, OpenAI-compatible endpoints, and deterministic demo fallback.
- Implement audits and channel-specific WhatsApp, Instagram, email, phone, and manual outreach.
- Implement consent enforcement, approval decisions, scheduling, UltraMsg, SMTP, manual-send flows, inbound webhooks, and delivery state.
- Implement unified conversations, attachments, call logs, intent/sentiment/buying-stage classification, suggestions, summaries, tasks, follow-ups, and calendar/ICS.

## Milestone 4 — Negotiation, proposals, clients, and delivery

PRD mapping: 9.19–9.24, 10.5, 13, 18.

- Implement editable packages and deterministic negotiation policies with mandatory approval requests.
- Implement proposal templates, totals, versions, previews, Playwright PDF output, storage, email, and lifecycle tracking.
- Implement transactional proposal acceptance, client/project creation, onboarding tasks, delivery milestones, and payment milestones.
- Complete accessible CRM Kanban/table workflows, stage history, probabilities, loss reasons, and follow-up controls.

## Milestone 5 — Analytics, administration, integrations, and data safety

PRD mapping: 9.2, 9.25–9.27, 12–16.

- Implement dashboard and filtered analytics queries, charts, activity feeds, exports, usage, and failure metrics.
- Implement notifications, immutable audit events, integration/AI logs, health checks, developer diagnostics, and Swagger UI.
- Implement encrypted credential settings and real connection tests for Apify, AI, UltraMsg, and SMTP.
- Implement versioned full backup/restore with safety backup, demo reset, database/file exports, and destructive-action safeguards.

## Milestone 6 — Product completion and release verification

PRD mapping: 15–20 and all criteria in 19.

- Complete responsive, keyboard-accessible light/dark UI states for every required page and action.
- Complete the required unit, frontend, API, worker, integration, and full 20-step Playwright journey.
- Write implementation-matched installation, architecture, database, API, integration, security, compliance, backup, troubleshooting, and testing documentation.
- Run `pnpm install`, `pnpm setup`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, Playwright end-to-end tests, and `pnpm build`.
- Verify every PRD acceptance criterion, complete the local demo lead-to-client workflow, and record final evidence in `PROGRESS.md`.
