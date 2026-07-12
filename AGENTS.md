# LeadPilot Local — Codex Instructions

## Required documents

Before planning or modifying files, read these documents completely:

1. `PRD.md`
2. `SKILLS.md`
3. `STYLE_GUIDE.md`

Treat these documents as the source of truth.

Priority when instructions conflict:

1. Security and data-safety requirements
2. PRD.md
3. STYLE_GUIDE.md
4. SKILLS.md
5. Existing implementation decisions

## Objective

Build the complete LeadPilot Local application described in `PRD.md`.

This is not a prototype, landing page, UI mock-up, or MVP.

The application must include:

- React frontend
- Node.js/Fastify backend
- SQLite database
- Prisma ORM
- Authentication
- Background worker
- Apify integration
- AI provider adapters
- Website verification
- Lead qualification
- Outreach approval
- CRM pipeline
- Conversation management
- Negotiation controls
- Proposal PDF generation
- Client and project management
- Analytics
- Demo mode
- Tests
- Documentation

## Working rules

- Work directly in the current repository.
- Use TypeScript throughout the project.
- Use pnpm as the package manager.
- Do not create placeholder buttons or fake API handlers.
- Do not leave TODO comments for required functionality.
- Do not stop after writing a plan.
- Do not ask questions for choices already resolved by the documents.
- Use sensible defaults for minor unspecified decisions.
- Never commit API keys, passwords, tokens, or real credentials.
- External integrations must have working adapters and demo fallbacks.
- The core application must work without external API keys.
- Demo data is permitted only when `DEMO_MODE=true` and must be clearly labelled.
- When `DEMO_MODE=false`, every campaign run must enqueue a background job that starts a new Apify Actor run and imports only its newly generated dataset.
- Live mode must never silently fall back to seeded data, simulated progress, mock integration success, or prewritten AI output.
- Follow the design and coding rules in `STYLE_GUIDE.md`.
- Use the architecture and skills described in `SKILLS.md`.
- Follow every acceptance criterion in `PRD.md`.

## Execution process

1. Read all required documents.
2. Inspect the repository.
3. Create `IMPLEMENTATION_PLAN.md`.
4. Create `PROGRESS.md`.
5. Create the monorepo structure.
6. Implement the project in tested vertical slices.
7. Update `PROGRESS.md` after each meaningful milestone.
8. Run relevant tests after each module.
9. Fix errors before moving forward.
10. Make Git checkpoint commits after stable milestones.

## Required verification

Before declaring the application complete, run:

```bash
pnpm install
pnpm setup
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```


Also run the Playwright end-to-end tests and verify the complete demo workflow.

The project is complete only when the acceptance criteria in PRD.md pass.
