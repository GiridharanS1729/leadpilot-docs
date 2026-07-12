# LeadPilot Local — Required Skills and Engineering Responsibilities

## 1. Purpose

This document defines the skills, technical capabilities, engineering disciplines, and role expectations required to build LeadPilot Local as a complete working application.

The application combines local lead discovery, scraping integration, website verification, AI analysis, outreach assistance, CRM, proposal generation, negotiation rules, background jobs, security, analytics, and local deployment.

A coding agent or development team must be able to cover all sections in this document.

---

## 2. Core Engineering Profile

The primary developer or coding agent should operate as a senior full-stack engineer with experience in:

- React applications.
- TypeScript monorepos.
- Node.js backend systems.
- REST API design.
- SQLite and relational modelling.
- Background job processing.
- AI-provider integrations.
- Third-party API integrations.
- Web scraping workflows.
- Security engineering.
- Automated testing.
- Local macOS development.
- Product-oriented UI/UX implementation.

---

## 3. Product and Domain Skills

## 3.1 Product architecture

Required abilities:

- Translate business goals into product modules.
- Break complex workflows into independent services.
- Define clear module boundaries.
- Design for local-first operation.
- Support optional integrations without making them mandatory.
- Build demo mode without weakening production behaviour.
- Define acceptance criteria before implementation.
- Avoid prototype-only decisions.

## 3.2 CRM and sales workflow knowledge

Required understanding:

- Lead lifecycle.
- Qualification.
- Outreach stages.
- Reply handling.
- Follow-ups.
- Sales objections.
- Proposal workflows.
- Negotiation rules.
- Won and lost deals.
- Client onboarding.
- Project handoff.
- Funnel analytics.

## 3.3 Local-business lead generation

Required understanding:

- Business directories.
- Location-based search.
- Review-count filtering.
- Chain and franchise identification.
- Contact data validation.
- Website-presence verification.
- Lead scoring.
- Outreach personalisation.
- Duplicate handling.

---

## 4. Frontend Engineering Skills

## 4.1 React and TypeScript

Required skills:

- React functional components.
- Hooks.
- Component composition.
- Controlled forms.
- Error boundaries.
- Lazy-loaded routes.
- Strict TypeScript.
- Generic reusable components.
- Type-safe API clients.
- Avoiding unnecessary re-renders.

## 4.2 Vite

Required skills:

- Vite configuration.
- Environment variables.
- Development proxy.
- Production builds.
- Code splitting.
- Asset handling.
- Monorepo package resolution.

## 4.3 Routing

Required skills:

- React Router.
- Protected routes.
- Nested routes.
- Route loaders where appropriate.
- Search-parameter-based filters.
- 404 and error routes.
- Breadcrumb generation.

## 4.4 Data fetching

Required skills:

- TanStack Query.
- Query keys.
- Cache invalidation.
- Pagination.
- Optimistic updates.
- Request cancellation.
- Background refresh.
- Error and retry strategies.

## 4.5 Forms and validation

Required skills:

- React Hook Form.
- Zod schemas.
- Dynamic forms.
- Field arrays.
- Dependent fields.
- Server-side error mapping.
- Accessible validation.
- Unsaved-change protection.

## 4.6 UI component systems

Required skills:

- Tailwind CSS.
- shadcn/ui.
- Radix primitives.
- Reusable component variants.
- Responsive layout.
- Accessible dialogs.
- Data tables.
- Tabs.
- Drawers.
- Command menus.
- Toast notifications.
- Skeleton loading.
- Empty states.

## 4.7 Dashboard and charting

Required skills:

- Recharts.
- Funnel charts.
- Line and bar charts.
- Responsive chart containers.
- Tooltips.
- Date filters.
- Empty chart states.
- Accessible chart labels.

---

## 5. Backend Engineering Skills

## 5.1 Node.js and TypeScript

Required skills:

- Modern Node.js.
- ESM or consistent module configuration.
- Async error handling.
- Streams where useful.
- File-system operations.
- Process signals.
- Graceful shutdown.
- Environment validation.
- Worker processes.

## 5.2 Fastify

Required skills:

- Plugin architecture.
- Route modules.
- Request and response schemas.
- Authentication hooks.
- Error handlers.
- Rate limiting.
- CORS configuration.
- Secure headers.
- Multipart handling.
- Swagger and OpenAPI.
- Fastify inject testing.

## 5.3 REST API design

Required abilities:

- Versioned APIs.
- Consistent resource naming.
- Pagination.
- Filtering.
- Sorting.
- Idempotent operations.
- Safe bulk actions.
- Consistent errors.
- Request IDs.
- Audit trails.
- Webhook endpoints.

## 5.4 Validation

Required skills:

- Shared Zod schemas.
- Request validation.
- Environment validation.
- AI output validation.
- CSV import validation.
- Database boundary validation.
- Error-path reporting.

---

## 6. Database Skills

## 6.1 Relational data modelling

Required abilities:

- Design normalised schemas.
- Select appropriate enums.
- Use join tables.
- Define unique constraints.
- Define indexes.
- Use foreign keys.
- Design cascade behaviour.
- Support soft deletion.
- Preserve audit history.
- Model versioned proposals.
- Model reversible lead merges.

## 6.2 Prisma

Required skills:

- Prisma schema design.
- Migrations.
- Seeding.
- Transactions.
- Relation queries.
- Pagination.
- Raw SQL when necessary.
- Prisma client packaging in a monorepo.
- Test database setup.

## 6.3 SQLite

Required understanding:

- File-based database operation.
- WAL mode.
- Locking behaviour.
- Transaction boundaries.
- Backup strategy.
- Restore strategy.
- Index performance.
- Concurrency limits.

## 6.4 Analytics queries

Required skills:

- Funnel aggregation.
- Grouping by time period.
- Conversion calculations.
- Revenue calculations.
- Stage-duration calculations.
- Source and category comparison.
- Query optimisation.

---

## 7. Background Job and Scheduling Skills

Required abilities:

- Build a persistent SQLite-backed job queue.
- Design job statuses and transitions.
- Implement retries.
- Implement exponential backoff.
- Implement concurrency limits.
- Prevent duplicate processing.
- Use job locks and lock expiry.
- Support job cancellation.
- Support scheduled jobs.
- Handle process restarts.
- Provide dead-letter or permanently failed states.
- Expose job logs in the UI.
- Implement worker heartbeat.
- Perform graceful shutdown.

Required job types:

- Apify run.
- Apify dataset import.
- Website verification.
- Lead scoring.
- Audit generation.
- Message generation.
- Follow-up scheduling.
- Proposal PDF generation.
- Email sending.
- UltraMsg sending.
- Backup creation.
- Export generation.

---

## 8. Web Scraping and Data Acquisition Skills

## 8.1 Apify integration

Required skills:

- Official Apify client.
- Actor execution.
- Run status polling.
- Run cancellation.
- Dataset retrieval.
- Configurable Actor IDs.
- Configurable Actor input.
- Configurable field mapping.
- Usage tracking.
- Retry handling.
- Raw-data retention.

## 8.2 Data extraction and normalisation

Required skills:

- Convert inconsistent source fields into a common lead schema.
- Normalise phone numbers.
- Normalise domains.
- Normalise addresses.
- Normalise business names.
- Parse social profile URLs.
- Preserve raw source data.
- Track source provenance.

## 8.3 Deduplication

Required skills:

- Exact matching.
- Fuzzy business-name matching.
- Phone matching.
- Email matching.
- Domain matching.
- Address comparison.
- Geographic proximity comparison.
- Confidence-based duplicate grouping.
- Reversible merge operations.

## 8.4 Responsible collection

Required understanding:

- Source terms and limitations.
- Rate limiting.
- Data minimisation.
- Source attribution.
- Retention controls.
- Avoiding restricted credential collection.
- Avoiding browser-login automation for Instagram.

---

## 9. Website Verification Skills

The engineer must understand:

- URL parsing.
- DNS resolution.
- HTTP requests.
- HTTPS and certificates.
- Redirect handling.
- Domain normalisation.
- Timeout handling.
- Content-type validation.
- HTML metadata parsing.
- DOM text extraction without executing JavaScript.
- Response-size limits.
- Basic parked-domain signals.
- Directory-site signals.
- Social-only detection.
- Business-name matching.
- Mobile viewport metadata.
- Contact and CTA detection.

Security-specific requirements:

- SSRF prevention.
- Private-IP blocking.
- Link-local blocking.
- Cloud metadata endpoint blocking.
- Redirect revalidation.
- Protocol allow-listing.
- Response-size limiting.
- Concurrency limiting.

---

## 10. AI Engineering Skills

## 10.1 Provider abstraction

Required skills:

- Common AI-provider interface.
- Ollama integration.
- Gemini integration.
- OpenAI-compatible API integration.
- Provider-specific error mapping.
- Timeout and cancellation.
- Model configuration.
- Per-feature model selection.

## 10.2 Prompt engineering

Required abilities:

- Create system prompts with clear boundaries.
- Request structured JSON.
- Include only necessary context.
- Prevent unsupported claims.
- Separate known facts from recommendations.
- Build reusable prompt templates.
- Version prompts.
- Store prompt metadata.

## 10.3 Structured outputs

Required skills:

- Zod validation.
- JSON parsing.
- Retry invalid output once.
- Deterministic fallback.
- Partial failure handling.
- Confidence fields.
- Evidence fields.
- Human-approval indicators.

## 10.4 AI features

Required experience implementing:

- Lead classification.
- Lead scoring.
- Website audit generation.
- Outreach generation.
- Reply intent classification.
- Sentiment analysis.
- Reply suggestions.
- Objection handling.
- Negotiation recommendations.
- Conversation summaries.
- Call-note summaries.
- Proposal content generation.
- Follow-up generation.

## 10.5 AI safety and reliability

Required abilities:

- Avoid hallucinated facts.
- Trace generated content to stored data.
- Label recommendations.
- Keep pricing and negotiation within deterministic rules.
- Require approval for restricted actions.
- Redact sensitive credentials.
- Log provider and model information.
- Track latency and token usage.

---

## 11. Integration Skills

## 11.1 UltraMsg

Required skills:

- Secure token storage.
- Server-side API calls.
- Webhook handling.
- Webhook-secret validation.
- Message status storage.
- Retry strategy.
- Conversation threading.
- Country-code handling.
- Manual-mode fallback.

## 11.2 SMTP

Required skills:

- SMTP configuration.
- TLS and secure ports.
- Connection testing.
- HTML and plain-text emails.
- Retry strategy.
- Error handling.
- Signature templates.
- Message logging.

## 11.3 Instagram manual workflow

Required abilities:

- Generate profile links.
- Generate copyable messages.
- Record manual sends and replies.
- Keep future integration behind an adapter.
- Avoid credential automation.

## 11.4 Optional n8n

Required understanding:

- Webhooks.
- Signed webhook payloads.
- Trigger endpoints.
- Optional workflow templates.
- Ensuring the core application works without n8n.

## 11.5 Cloudflare Tunnel

Required understanding:

- Local webhook exposure.
- Environment configuration.
- Security considerations.
- Development versus production tunnel setup.

---

## 12. Security Engineering Skills

Required knowledge:

- OWASP web risks.
- Authentication security.
- Password hashing with Argon2.
- HTTP-only cookies.
- CSRF protection.
- XSS protection.
- Secure headers.
- Rate limiting.
- Brute-force protection.
- Input validation.
- Output sanitisation.
- Secure secret handling.
- Encryption at rest.
- Log redaction.
- Webhook validation.
- SSRF prevention.
- File upload validation.
- Backup integrity.
- Safe database reset.

Required security implementation tasks:

- Never expose provider tokens to the frontend.
- Never log passwords or full tokens.
- Encrypt integration credentials in the database.
- Mask secret values in UI and logs.
- Validate every external URL.
- Add request-size limits.
- Sanitize proposal and email HTML.
- Use safe file names and storage paths.
- Protect destructive actions with confirmation.

---

## 13. PDF and Document Generation Skills

Required skills:

- HTML proposal templates.
- CSS print styling.
- Playwright PDF generation.
- Page-break handling.
- Header and footer generation.
- Currency calculations.
- Tax and discount calculations.
- Versioned proposals.
- Local file storage.
- Safe file naming.
- Download endpoints.

---

## 14. Testing Skills

## 14.1 Unit testing

Required skills:

- Vitest.
- Pure function testing.
- Mocking provider adapters.
- Testing validation schemas.
- Testing calculations.
- Testing scoring rules.
- Testing consent restrictions.
- Testing negotiation limits.

## 14.2 Frontend testing

Required skills:

- React Testing Library.
- Form interactions.
- Accessible element queries.
- Loading and error states.
- Dialog and confirmation flows.
- Query-client testing.

## 14.3 Backend testing

Required skills:

- Fastify inject.
- Authentication tests.
- API validation tests.
- Transaction tests.
- Webhook tests.
- Integration-adapter mocks.

## 14.4 End-to-end testing

Required skills:

- Playwright.
- Browser setup.
- Database reset before tests.
- Complete user-flow tests.
- PDF-download verification.
- Stable selectors.
- Screenshot and trace capture on failure.

## 14.5 Test-quality expectations

- Avoid tests that only confirm implementation details.
- Test user-visible behaviour.
- Test important failure paths.
- Test external API unavailability.
- Test worker restart behaviour.
- Ensure tests run through documented commands.

---

## 15. Local macOS and Tooling Skills

Required understanding:

- Intel-based macOS limitations.
- Node.js installation through nvm or equivalent.
- pnpm installation.
- Local SQLite files.
- Playwright browser installation.
- Ollama on Intel Mac.
- Environment variables.
- File permissions.
- Port conflicts.
- Process termination.
- Shell scripts compatible with macOS.

Required commands:

```bash
pnpm install
pnpm setup
pnpm dev
pnpm build
pnpm start
pnpm test
pnpm lint
pnpm typecheck
pnpm db:studio
pnpm db:reset
pnpm worker
```

---

## 16. DevOps and Release Skills

Even though the product is local-first, the engineer must know:

- Environment configuration.
- Reproducible setup scripts.
- Production builds.
- Graceful process startup and shutdown.
- Local backups.
- Restore procedures.
- Health checks.
- Structured logs.
- Release notes.
- Semantic versioning.
- Optional Docker packaging.
- Optional cloud deployment considerations.

---

## 17. Documentation Skills

Required documentation output:

- README.
- Installation guide.
- Environment-variable guide.
- Architecture overview.
- Database overview.
- API documentation.
- Apify setup.
- UltraMsg setup.
- SMTP setup.
- Gemini setup.
- Ollama setup.
- Cloudflare Tunnel setup.
- Optional n8n setup.
- Backup and restore.
- Troubleshooting.
- Security notes.
- Outreach compliance notes.
- Development commands.
- Testing commands.

Documentation must match the actual implementation.

---

## 18. UI/UX Skills

Required abilities:

- Design a professional CRM interface.
- Prioritise information density without clutter.
- Design responsive tables.
- Create mobile card alternatives.
- Use consistent spacing and typography.
- Create clear status indicators.
- Build accessible dialogs and forms.
- Use skeletons and empty states.
- Provide clear confirmation for destructive actions.
- Avoid excessive gradients and animation.
- Design useful dashboard visualisations.
- Present AI confidence and evidence clearly.
- Make approval-required actions obvious.

---

## 19. Engineering Quality Standards

The implementation must demonstrate:

- Strict TypeScript.
- Small focused modules.
- Shared schemas.
- No duplicated business rules.
- No unvalidated external data.
- No hidden pricing logic inside prompts.
- Clear error handling.
- Clear logging.
- Transactional updates for important workflows.
- Reversible destructive operations where possible.
- No placeholder buttons.
- No unfinished TODOs in required features.
- No hard-coded API keys.
- No hard-coded demo-only values in production paths.

---

## 20. Suggested Role Breakdown

A single advanced coding agent may cover all roles. A human team can divide work as follows.

### Product architect

- Owns PRD interpretation.
- Defines module boundaries.
- Protects scope and acceptance criteria.

### Frontend engineer

- Builds responsive dashboard and workflows.
- Implements forms, tables, charts, and accessibility.

### Backend engineer

- Builds APIs, authentication, jobs, and business logic.

### Database engineer

- Designs Prisma schema, indexes, migrations, and analytics queries.

### AI engineer

- Builds provider adapters, prompts, structured outputs, and validation.

### Integration engineer

- Implements Apify, UltraMsg, SMTP, Cloudflare Tunnel, and optional n8n.

### Security engineer

- Reviews authentication, encryption, SSRF prevention, validation, and logs.

### QA engineer

- Implements unit, integration, and end-to-end tests.

### UX designer

- Applies the visual and interaction style guide.

### Technical writer

- Maintains setup, architecture, integration, and troubleshooting documentation.

---

## 21. Completion Checklist

A developer or coding agent is qualified to complete the project when it can:

- Create the monorepo.
- Configure all packages.
- Design the database.
- Implement secure authentication.
- Build the frontend dashboard.
- Build the API.
- Build the worker.
- Implement Apify integration.
- Implement website verification safely.
- Implement deduplication.
- Implement lead scoring.
- Implement AI adapters.
- Implement outreach approval.
- Implement conversation management.
- Implement negotiation rules.
- Generate proposal PDFs.
- Convert deals to projects.
- Build analytics.
- Implement backups.
- Add demo mode.
- Write automated tests.
- Run and fix all checks.
- Document exact setup commands.
