# LeadPilot Local

LeadPilot Local is a pnpm TypeScript monorepo with a React frontend, Fastify API, Supabase PostgreSQL/Prisma database, and persistent background worker.

## Setup

```bash
pnpm install
pnpm setup
pnpm dev
```

The frontend runs at `http://localhost:5173`; the API and Swagger UI run at `http://localhost:4000` and `http://localhost:4000/docs`.

## Live campaign data

Set `DEMO_MODE=false`, `ALLOW_LIVE_SCRAPING=true`, `APIFY_API_TOKEN`, and `APIFY_ACTOR_ID` in `.env`. Configure Actor field names, input template, and dataset mappings through `/api/v1/settings/apify`. Clicking **Run campaign** creates a persistent campaign job. The worker starts a fresh Actor run, polls it, imports the newly generated dataset, preserves raw snapshots, deduplicates, verifies websites, scores leads, and records progress.

Live mode never falls back to demo businesses or mock provider success. If Apify or AI is unavailable, the run records a visible failure or partial completion. Set `DEMO_MODE=true` only for the clearly labelled fictional workflow used in development and tests.

## Verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```
