# LeadPilot Local Progress

Last updated: 2026-07-13

## Fresh campaign-run workflow

- [x] Persist campaign runs, stage logs, raw records, source snapshots, progress counters, Apify IDs, dataset IDs, usage, retry counts, and errors.
- [x] `POST /api/v1/campaigns/:id/runs` enqueues a persistent worker job instead of scraping in the HTTP request.
- [x] Add campaign run list, detail, progress, logs, cancel, and retry endpoints.
- [x] Build Actor input from current campaign values and configurable Apify field names/template/mappings.
- [x] Worker starts a new Actor run, polls, fetches its new dataset once, imports, deduplicates, verifies, scores, and records partial AI failure without fake success.
- [x] Campaign UI runs the backend workflow and polls database-backed progress without fake timers.
- [x] Demo endpoints and simulated replies are unavailable when `DEMO_MODE=false`.
- [x] Live-mode dashboard, campaign counts, lead lists, and exports exclude demo records and rank the strongest opportunities first.
- [x] Require a campaign target title, dynamic location, and requested lead count with a default of ten.
- [x] Restrict live discovery and imports to open businesses with no listed website and at least one Instagram, Facebook, or LinkedIn profile.
- [x] Provide reusable campaign-target presets and saved targets with a custom-entry option.
- [x] Persist freelancer campaign preferences for rating, reviews, qualification score, outreach limits, and contact channels.
- [x] Display lead scores out of 100 and differentiate them using review, rating, contact, social, owner, and location signals.
- [x] Show persistent campaign-run history cards with sequence, timing, specification, location, counters, run-scoped leads, and safe deletion.
- [x] Reuse deduplicated leads across campaign runs through source snapshots instead of creating repeated lead records.
- [x] Allow encrypted Apify token replacement and Actor configuration from the Settings UI without returning secrets to the frontend.
- [x] Restrict campaign places to the configured Coimbatore, Tamil Nadu, Chennai, Bangalore, Erode, Tiruppur, Salem, Madurai, and Tiruchirappalli list.
- [x] Export all leads or an individual campaign run as CSV, XLSX, and PDF.
- [x] Preserve website-less Apify results with All and My Rule lead views while enriching only social-qualified matches.
- [ ] Live Apify end-to-end verification requires local credentials.

## Functional modules

- [ ] 9.1 Authentication and onboarding
- [x] First-time admin registration
- [x] Refresh authentication from the secure session cookie and persist the signed-in UI status in local storage.
- [x] Persist completed profile state in SQLite and keep login sessions valid for 30 days.
- [x] Store working days and multiple hourly availability selections separately in the business profile.
- [ ] Login, logout, password change, recovery key, persistent expiry-bound sessions
- [ ] HTTP-only cookies, CSRF protection, protected routes, and login rate limiting
- [ ] Complete onboarding fields, optional credentials, and demo-mode selection
- [ ] 9.2 Database-backed dashboard metrics, charts, activity, priority leads, and follow-ups
- [ ] 9.3 Campaign create, edit, duplicate, pause/resume, archive, confirmed delete, and scheduling
- [ ] Campaign targeting, filters, contact limits, package, and transparent target calculations/override
- [x] 9.4 Apify start/monitor/cancel/retry, configurable mapping, dataset import, raw records, and usage adapter
- [x] Manual lead entry, mapped CSV import, and demo discovery
- [ ] 9.5 Automatic duplicate grouping, suggested winner, manual merge, history, and reversal work (keep/ignore remains)
- [ ] 9.6 Secure live website checks, classification, evidence, metadata, and errors work (manual correction/screenshot remains)
- [ ] 9.7 Rules, optional AI, combined score, confidence, breakdown, recommendations, intent, and risk
- [ ] 9.8 Paginated lead table/card views, sorting, search, filters, columns, bulk actions, saved views, and exports
- [x] Preserve and visibly select the lead scope from URL parameters, including campaign-run navigation.
- [x] Add live Pipeline and Automations workspace tabs with polling and job retry/cancel controls.
- [x] Store application data in Supabase PostgreSQL and add live Inbox, Proposals, and Tasks tabs.
- [x] Transactionally migrate and verify all existing SQLite application records in Supabase.
- [ ] 9.9 Complete lead detail information, history, timeline, raw data, logs, and required actions
- [ ] 9.10 Evidence-based personalised website audits with labelled facts and recommendations
- [ ] 9.11 Multi-channel outreach, consent enforcement, approval queue, edit/reject/regenerate/copy/schedule/send
- [ ] 9.12 Versioned channel-specific WhatsApp, Instagram, email, and call content with tone controls
- [x] Generate, regenerate, and delete varied Gemini outreach drafts with portfolio-backed trust messaging, and copy approved WhatsApp `wa.me` links.
- [x] Generate humanized detailed proposals, edit totals in a modal, and download in-memory PDFs with client needs and deliverables.
- [ ] 9.13 Encrypted UltraMsg configuration, send/webhook/status/retry/threading, opt-out, and manual fallback
- [ ] 9.14 Instagram profile/copy/manual send/reply workflow and future adapter boundary
- [ ] 9.15 SMTP configuration/testing, text/HTML send, templates, signature, failures/retry, and opt-out
- [ ] 9.16 Click-to-call, scripts, call timing/outcome/notes/follow-up, summaries, objections, and interest
- [ ] 9.17 Conversation storage, simulated reply, intent and suggestions work (unified inbox/filtering remains)
- [x] Store approved sent outreach and manual inbound/outbound messages in Supabase, with a sidebar AI conversation assistant for humanized Gemini continuations from full thread history.
- [x] 9.18 Demo sales responses include confidence, intent, action, approval flag, and reason
- [ ] 9.19 Deterministic negotiation engine and approval requests for every restricted commitment
- [ ] 9.20 Three seeded service packages (editing remains)
- [ ] 9.21 CRM Kanban/table, accessible stage changes, history/duration, values, probability, next action, follow-up, win/loss
- [ ] 9.22 Tasks, automated bounded follow-ups, reminders/recurrence, calendar views, ICS, and Google Calendar URL
- [ ] 9.23 Versioned proposal totals, PDF storage/download, status, and project conversion work (templates/preview/email remain)
- [ ] 9.24 Transactional client/project creation and payment/delivery milestones work (management UI remains)
- [ ] 9.25 Filtered funnel/performance/usage analytics with CSV and JSON exports
- [ ] 9.26 Persistent notifications and complete audit-event coverage
- [ ] 9.27 General, AI, Apify, WhatsApp, email, sales, data, and developer settings
- [ ] Credentials encrypted at rest, masked, and never returned to the frontend

## Architecture, security, and operations

- [ ] 10.1 Required TypeScript pnpm monorepo and storage structure
- [ ] 10.2 React/Vite/Tailwind/shadcn-style UI, Router, TanStack Query, Hook Form/Zod, Recharts, Lucide, and Sonner
- [ ] 10.3 Fastify/Zod/Prisma/SQLite API with JWT cookie auth, Argon2, and Pino
- [ ] 10.4 Persistent SQLite queue core supports retry/backoff, locking, dead-letter, cancellation, heartbeat, and logs (processor coverage/UI remains)
- [ ] 10.5 Sanitised HTML templates and Playwright proposal PDF generation
- [ ] 10.6 Ollama, Gemini, and OpenAI-compatible adapters with versioned prompts, validation/retry, logs, cancellation, and fallback
- [ ] 11 All required database models with timestamps, indexes, constraints, relations, cascades, and soft deletion
- [ ] 12 All versioned API modules with auth, Zod, errors, request IDs, logs, pagination/filter/sort, rate limits, and OpenAPI
- [ ] 13 Input/output security, CSRF, cookies, hashing, encryption, headers, limits, validation, redaction, and backup safety
- [x] Website-check SSRF protections, redirect revalidation, protocol/IP blocks, time/size/redirect limits, and no script execution
- [ ] 14 Clearly labelled demo mode with 20+ realistic leads and simulated integrations/flows
- [ ] 15 CSV mapping/preview/validation/deduplication/summary/errors and all required exports
- [ ] Version-compatible full backup/restore with local files, safety backup, and history
- [ ] 16 Indexed/paginated/lazy/cancellable/bounded performance and reliable transactional failure handling
- [ ] Keyboard-accessible, responsive desktop/tablet/mobile UI with semantic and contrast requirements
- [ ] 17 All required install/setup/dev/build/start/test/lint/typecheck/database/worker commands
- [ ] `pnpm setup` validates Node, creates env/storage, generates/migrates/seeds DB, guides admin, and prints URLs
- [ ] 18 Vitest, React Testing Library, Fastify inject, and Playwright configuration
- [ ] Tests for authentication, calculations, deduplication, classification, scoring, consent, approvals, negotiation, proposals, pipeline, worker, API, CSV, and backup
- [ ] Complete required 20-step Playwright journey

## Documentation

- [ ] README and installation/environment guides
- [ ] Architecture, database, and API documentation
- [ ] Apify, UltraMsg, SMTP, Gemini, Ollama, Cloudflare Tunnel, and optional n8n guides
- [ ] Backup/restore, troubleshooting, security, outreach compliance, commands, and testing guides

## PRD acceptance criteria

- [x] Installation succeeds
- [x] Local setup succeeds via `pnpm run setup` (`pnpm setup` is reserved by pnpm 10)
- [ ] Frontend, API, and worker start
- [x] Registration and login work
- [x] Onboarding works
- [x] Campaign creation works
- [x] Lead calculations work
- [x] Demo discovery works
- [ ] Apify integration works when configured
- [x] Manual and mapped CSV leads import correctly with validation summaries
- [x] Duplicate grouping, manual merge history, and reversal work
- [x] Website verification works in the demo vertical slice
- [x] Lead scoring works
- [x] Audit generation works
- [x] Outreach generation works
- [x] First-contact approval rules work
- [ ] Manual WhatsApp and Instagram flows work
- [ ] UltraMsg works when configured
- [ ] SMTP works when configured
- [ ] Inbox works (conversation thread exists; unified inbox remains)
- [x] Reply suggestions work in demo mode
- [ ] Negotiation limits are enforced
- [ ] Follow-ups work
- [x] CRM stage updates and history work
- [x] Proposal PDFs work
- [x] Accepted proposals create projects
- [x] Dashboard values use database data
- [ ] Backup and restore work
- [ ] Demo data reset works
- [ ] Responsive UI works
- [x] Current unit tests pass
- [x] Current API integration tests pass
- [x] Current complete demo lead-to-project end-to-end journey passes
- [x] Linting passes at current checkpoint
- [x] Type checking passes at current checkpoint
- [x] Production build succeeds at current checkpoint
- [ ] No required button is non-functional
- [ ] No unfinished placeholder features remain
- [ ] Secrets are not committed
- [ ] README instructions match the implementation

## Verification evidence

- [x] `pnpm install`
- [ ] `pnpm setup`
- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] `pnpm test` (24 tests passing)
- [x] `pnpm exec playwright test`
- [x] `pnpm build`
- [x] Complete demo lead-to-client workflow verified locally
