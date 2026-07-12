# LeadPilot Local — Design and Engineering Style Guide

## 1. Purpose

This document defines the visual design, interaction behaviour, content tone, accessibility standards, frontend conventions, and code-style rules for LeadPilot Local.

The product should feel like a focused professional CRM used daily by a freelance web developer. It must prioritise clarity, trust, speed, and useful information over decorative effects.

---

## 2. Product Design Principles

### 2.1 Clear before clever

- Prefer understandable labels over creative wording.
- Make every action easy to identify.
- Avoid hidden controls.
- Avoid decorative UI that reduces readability.

### 2.2 Dense but not crowded

- Lead and campaign screens contain substantial data.
- Use clear grouping, spacing, tabs, and progressive disclosure.
- Do not place every field on one screen without hierarchy.

### 2.3 Human control for sensitive actions

Sensitive actions must visibly require approval:

- First-contact outreach.
- Discounts.
- Below-minimum pricing.
- Rush delivery.
- Refund promises.
- Legal commitments.
- Bulk sending.
- Permanent deletion.

### 2.4 Evidence-based AI

AI output must display:

- Confidence.
- Evidence.
- Source data.
- Whether human approval is required.
- Clear distinction between detected facts and suggestions.

### 2.5 Local-first trust

The interface must make it clear when:

- Data is stored locally.
- An external integration is active.
- A provider key is missing.
- Demo data is being used.
- A request failed but local data remains safe.

---

## 3. Visual Direction

The interface should be:

- Professional.
- Modern.
- Minimal.
- Calm.
- Data-focused.
- Responsive.
- Accessible.

Avoid:

- Excessive gradients.
- Heavy glassmorphism.
- Neon colours.
- Constant motion.
- Oversized hero sections inside the application.
- Decorative illustrations that take space from core workflows.
- Multiple competing accent colours.

---

## 4. Layout System

## 4.1 Application shell

Desktop structure:

```text
┌───────────────┬────────────────────────────────────┐
│ Sidebar       │ Top bar                            │
│               ├────────────────────────────────────┤
│ Navigation    │ Page header                        │
│               │ Filters / actions                  │
│               ├────────────────────────────────────┤
│               │ Main content                       │
│               │                                    │
└───────────────┴────────────────────────────────────┘
```

### Sidebar

- Expanded width: approximately 240–264 px.
- Collapsed width: approximately 64–72 px.
- Keep primary navigation visible.
- Use section labels sparingly.
- Show active route clearly.
- Include settings and help near the bottom.

### Top bar

Include:

- Global search.
- Command menu trigger.
- Notifications.
- Theme switcher.
- User menu.

### Main content

- Use a maximum content width only on form-heavy or reading pages.
- Dashboard and table pages may use the full available width.
- Keep page padding consistent.

## 4.2 Responsive behaviour

### Desktop

- Full sidebar.
- Multi-column cards.
- Table-first lead views.

### Tablet

- Collapsible sidebar.
- Two-column cards where possible.
- Horizontal table scrolling when required.

### Mobile

- Drawer navigation.
- One-column layout.
- Card view for lead data.
- Bottom-aligned full-width primary actions when helpful.
- Avoid tiny table text.

---

## 5. Spacing System

Use a four-pixel base grid.

Recommended spacing tokens:

| Token | Value | Use |
|---|---:|---|
| `space-1` | 4 px | Icon gaps, compact controls |
| `space-2` | 8 px | Label-to-input spacing |
| `space-3` | 12 px | Compact card spacing |
| `space-4` | 16 px | Standard component spacing |
| `space-5` | 20 px | Card padding |
| `space-6` | 24 px | Section padding |
| `space-8` | 32 px | Major section gap |
| `space-10` | 40 px | Page-section separation |
| `space-12` | 48 px | Large empty-state separation |

Rules:

- Standard page padding: 24 px desktop, 16 px mobile.
- Standard card padding: 20–24 px desktop, 16 px mobile.
- Form field vertical gap: 16–20 px.
- Page title to content gap: 20–24 px.

---

## 6. Typography

Use a system-friendly sans-serif font stack.

Recommended:

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
  "Segoe UI", sans-serif;
```

Typography scale:

| Role | Size | Weight | Line height |
|---|---:|---:|---:|
| Page title | 28–32 px | 700 | 1.2 |
| Section title | 20–24 px | 650–700 | 1.3 |
| Card title | 16–18 px | 600 | 1.4 |
| Body | 14–16 px | 400 | 1.5 |
| Table text | 13–14 px | 400–500 | 1.4 |
| Label | 13–14 px | 500–600 | 1.3 |
| Caption | 12–13 px | 400 | 1.4 |

Rules:

- Avoid using all caps for long labels.
- Use tabular numbers for metrics and monetary values.
- Use stronger weight instead of oversized text for card metrics.
- Do not use more than three font weights on one page.

---

## 7. Colour System

The application must support light and dark themes.

Use semantic design tokens rather than hard-coded component colours.

Required semantic tokens:

- `background`
- `foreground`
- `card`
- `card-foreground`
- `popover`
- `popover-foreground`
- `primary`
- `primary-foreground`
- `secondary`
- `secondary-foreground`
- `muted`
- `muted-foreground`
- `accent`
- `accent-foreground`
- `border`
- `input`
- `ring`
- `success`
- `warning`
- `danger`
- `info`

Recommended visual direction:

- Neutral slate or zinc foundation.
- One restrained blue, indigo, or teal primary accent.
- Green for success.
- Amber for warnings.
- Red for destructive states.
- Blue for informational states.

Rules:

- Never rely on colour alone to communicate status.
- Include icon and text labels.
- Maintain accessible contrast.
- Avoid bright saturated backgrounds for large areas.
- Use tinted surfaces for status callouts.

---

## 8. Borders, Radius, and Shadows

### Border radius

| Component | Radius |
|---|---:|
| Inputs and buttons | 6–8 px |
| Cards | 10–12 px |
| Dialogs and drawers | 12–16 px |
| Pills and badges | Fully rounded |

### Borders

- Use subtle one-pixel borders.
- Use stronger borders only for selected or error states.
- Prefer borders over heavy shadows for structure.

### Shadows

- Keep shadows soft and minimal.
- Use stronger shadows only for dialogs, popovers, and dragged cards.
- Avoid permanent large floating shadows on normal cards.

---

## 9. Iconography

Use Lucide React icons.

Rules:

- Default icon size: 16–18 px.
- Navigation icons: 18–20 px.
- Empty-state icons: 32–48 px.
- Always pair unfamiliar icons with labels.
- Do not mix multiple icon libraries.
- Keep stroke widths visually consistent.

---

## 10. Motion and Animation

Motion should support understanding, not decoration.

Use animation for:

- Sidebar expansion.
- Dialog opening.
- Toast entry.
- Table row updates.
- Kanban drag feedback.
- Loading indicators.
- Progress transitions.

Rules:

- Typical duration: 150–220 ms.
- Avoid animations longer than 300 ms for normal UI.
- Respect `prefers-reduced-motion`.
- Avoid continuous decorative animation.
- Avoid page transitions that delay navigation.

---

## 11. Page Header Pattern

Each page should use:

```text
Page title
One-line explanation
Primary and secondary actions
Optional filters or status information
```

Example:

```text
Campaigns
Create and manage local-business lead campaigns.
[Import] [Create campaign]
```

Rules:

- One primary action per page where possible.
- Keep destructive actions inside menus or danger zones.
- Place global page actions in a consistent top-right area.

---

## 12. Cards

Use cards for:

- Metric summaries.
- Settings groups.
- Lead summary panels.
- Website-verification reports.
- AI recommendations.
- Empty states.

Card structure:

```text
Title                         Optional action
Description or context
Main content
Optional footer
```

Rules:

- Do not wrap every element in a card.
- Use cards to group related information.
- Avoid nested cards deeper than one level.

---

## 13. Tables

Tables are central to LeadPilot Local.

Required table behaviour:

- Sticky header where useful.
- Pagination.
- Sorting.
- Filtering.
- Search.
- Column visibility.
- Row selection.
- Bulk action bar.
- Loading skeleton.
- Empty state.
- Error state.

Rules:

- Keep row height between 44 and 56 px.
- Align numbers to the right.
- Align text to the left.
- Place primary entity name in the first major column.
- Use badges for status.
- Use a trailing action menu.
- Avoid more than two lines in a normal cell.
- Use tooltips or details panels for overflow content.

Mobile behaviour:

- Switch to cards for complex rows.
- Keep bulk selection available.
- Preserve primary actions.

---

## 14. Forms

Form structure:

- Group related fields.
- Use clear section headings.
- Place help text under the label or field.
- Show required fields explicitly.
- Use inline validation.
- Preserve entered data after recoverable errors.

Field layout:

- One column for narrow or complex forms.
- Two columns for simple related fields on desktop.
- Always one column on small mobile screens.

Rules:

- Use labels, not placeholders, as the primary description.
- Use sensible input types.
- Use select controls only when options are known and limited.
- Use comboboxes for searchable options.
- Use multi-select chips for categories and tags.
- Confirm before discarding unsaved changes.

---

## 15. Buttons and Actions

Button hierarchy:

### Primary

Use for the main action:

- Create campaign.
- Save settings.
- Approve message.
- Generate proposal.

### Secondary

Use for supporting actions:

- Preview.
- Duplicate.
- Test connection.
- Export.

### Ghost

Use for compact toolbar actions:

- Row menu.
- Close.
- More options.

### Destructive

Use for:

- Delete.
- Reset database.
- Remove integration credentials.

Rules:

- Use verb-first labels.
- Do not use “Submit” when a more specific label exists.
- Disable buttons while an action is running.
- Show progress text for long actions.
- Do not use browser alerts.

---

## 16. Status Badges

Use badges for:

- Lead stage.
- Website status.
- Proposal status.
- Job status.
- Consent status.
- Integration health.

Each badge must include readable text.

Examples:

- `Qualified`
- `No website`
- `Awaiting approval`
- `Opted out`
- `Failed`
- `Connected`

Avoid showing raw enum values such as `NO_WEBSITE` directly to the user.

---

## 17. Lead Score Presentation

Display:

- Numeric score.
- Score category.
- Confidence.
- Breakdown.
- Positive signals.
- Negative signals.

Recommended categories:

| Score | Label |
|---:|---|
| 80–100 | Excellent |
| 65–79 | Strong |
| 50–64 | Moderate |
| 30–49 | Weak |
| Below 30 | Poor |

The score must not be represented only by colour.

---

## 18. AI Output Presentation

Every AI output panel should include:

- Generated content.
- Confidence indicator.
- Evidence or source chips.
- Generated timestamp.
- Provider and model in technical details.
- Regenerate action.
- Edit action.
- Approval requirement.

Use clear labels:

- **Detected fact**
- **Inferred opportunity**
- **Recommendation**
- **Needs review**

Never present uncertain AI output as confirmed business information.

---

## 19. Approval Queue Style

The approval queue should make decisions easy.

Layout:

```text
Lead summary
Channel and consent status
Generated message
Personalisation evidence
Risk warning
Previous contact attempts
Recommended send time
Actions
```

Primary action:

- Approve and send.
- Approve and copy.
- Approve and open channel.

Secondary actions:

- Edit.
- Regenerate.
- Schedule.
- Reject.

Warnings must be clearly visible for:

- Unknown consent.
- Duplicate outreach.
- Daily-limit risk.
- Opt-out status.
- Bulk approval.

---

## 20. CRM Kanban Style

Kanban columns should show:

- Stage title.
- Lead count.
- Expected value.
- Compact lead cards.

Lead card content:

- Business name.
- Category.
- City.
- Lead score.
- Expected value.
- Next action.
- Follow-up date.

Rules:

- Use drag-and-drop with clear drop zones.
- Preserve keyboard-accessible stage changes.
- Confirm restricted transitions.
- Record stage history automatically.
- Avoid very wide cards.

---

## 21. Charts and Analytics

Rules:

- Use one clear purpose per chart.
- Include chart title and short context.
- Include accessible labels.
- Use consistent date ranges.
- Show exact values in tooltips.
- Provide empty states.
- Avoid 3D charts.
- Avoid pie charts with many categories.
- Prefer bars for category comparisons.
- Prefer lines for time-series data.
- Use funnels only for actual funnel stages.

---

## 22. Empty States

Every major page must provide a useful empty state.

An empty state should include:

- Clear title.
- Reason or explanation.
- One recommended action.
- Optional secondary action.

Example:

```text
No campaigns yet
Create a campaign to start discovering local businesses.
[Create campaign]
```

Do not use empty states only as decoration.

---

## 23. Loading States

Use:

- Skeletons for cards and tables.
- Inline spinners for buttons.
- Progress indicators for long jobs.
- Background-job status for scraping and website verification.

Rules:

- Do not block the full application for background work.
- Show that the job continues when the user changes pages.
- Provide cancel action when supported.

---

## 24. Error States

Error messages must:

- Explain what failed.
- Avoid exposing secrets or stack traces.
- Provide a useful next action.
- Include a request ID when relevant.

Example:

```text
Website verification failed
The domain did not respond within 15 seconds.
[Retry verification] [View technical details]
```

Use technical details inside expandable sections.

---

## 25. Notifications and Toasts

Use toast notifications for:

- Save success.
- Copy success.
- Job queued.
- Message approved.
- Recoverable error.

Use persistent in-app notifications for:

- Reply received.
- Follow-up due.
- Proposal accepted.
- Job permanently failed.
- Integration failure.

Do not use toasts for information that must remain visible.

---

## 26. Destructive Actions

Destructive actions require confirmation.

Confirmation dialog must include:

- Action name.
- Affected entity.
- Consequence.
- Reversibility information.
- Destructive confirmation button.

For high-risk actions such as deleting all data, require typed confirmation.

---

## 27. Accessibility Standards

Required standards:

- Keyboard navigation.
- Visible focus ring.
- Semantic headings.
- Form labels.
- Accessible descriptions.
- Dialog focus trapping.
- Escape-key support.
- Minimum touch-target size.
- Sufficient colour contrast.
- Reduced-motion support.
- Screen-reader-friendly status updates.

Do not use colour as the only signal.

---

## 28. Content and Writing Style

The product voice should be:

- Clear.
- Professional.
- Helpful.
- Direct.
- Neutral.
- Non-judgmental.

Use simple language.

Preferred labels:

- `Create campaign`
- `Verify website`
- `Generate audit`
- `Approve message`
- `Mark as sent`
- `Schedule follow-up`
- `Generate proposal`

Avoid vague labels:

- `Proceed`
- `Do it`
- `Submit`
- `Process`
- `Execute`

Error copy should explain recovery.

Avoid blaming the user.

Bad:

```text
You entered an invalid URL.
```

Better:

```text
Enter a complete URL beginning with http:// or https://.
```

---

## 29. Outreach Content Style

Outreach messages should be:

- Personalised.
- Short.
- Honest.
- Respectful.
- Relevant to the business.
- Free from fake urgency.
- Free from exaggerated promises.
- Easy to decline.

Avoid:

- “Guaranteed growth.”
- “Limited offer, act now.”
- “I noticed your business has no online presence” when it has social profiles.
- Generic praise that is not supported by data.
- Fake owner names.

Separate:

- Verified observations.
- Inferred opportunity.
- Proposed solution.

---

## 30. Code Style

## 30.1 TypeScript

Rules:

- Enable strict mode.
- Avoid `any`.
- Prefer `unknown` and validate.
- Use explicit return types for public functions.
- Use discriminated unions for states.
- Use enums or constant objects for stable domain values.
- Keep shared types in shared packages.
- Avoid duplicated API types.

## 30.2 Naming

Use:

- `camelCase` for variables and functions.
- `PascalCase` for components, classes, and types.
- `UPPER_SNAKE_CASE` for environment variables.
- `kebab-case` for file names unless framework conventions require otherwise.
- Singular model names.
- Plural REST resource paths.

Examples:

```text
lead-score.service.ts
LeadScoreCard.tsx
createCampaignSchema
WEBSITE_CHECK_TIMEOUT_MS
/api/v1/leads
```

## 30.3 Functions

- Keep functions focused.
- Prefer pure functions for calculations and scoring.
- Keep side effects in services or adapters.
- Avoid deep nesting.
- Return early for invalid states.
- Use descriptive names.

## 30.4 Components

- Separate data loading from presentation where useful.
- Avoid oversized page components.
- Extract reusable domain components.
- Keep component props typed.
- Avoid passing entire large objects when only a few fields are required.

## 30.5 Business rules

- Keep lead-scoring rules outside AI prompts.
- Keep negotiation rules in deterministic code and database configuration.
- Keep consent restrictions in shared server-side policies.
- Never rely on frontend-only enforcement.

---

## 31. API Style

Base path:

```text
/api/v1
```

Response success example:

```json
{
  "data": {
    "id": "lead_123",
    "businessName": "Example Studio"
  },
  "meta": {
    "requestId": "req_123"
  }
}
```

Response error example:

```json
{
  "error": {
    "code": "LEAD_NOT_FOUND",
    "message": "The requested lead could not be found.",
    "details": null
  },
  "meta": {
    "requestId": "req_123"
  }
}
```

Rules:

- Use consistent error codes.
- Use appropriate HTTP status codes.
- Validate query parameters.
- Use cursor or page pagination consistently.
- Do not expose stack traces in production.

---

## 32. Logging Style

Use structured Pino logs.

Include:

- Timestamp.
- Level.
- Message.
- Request ID.
- Entity ID when relevant.
- Job ID when relevant.
- Integration name when relevant.
- Error code.

Never log:

- Passwords.
- Full API keys.
- Session tokens.
- Recovery keys.
- Full webhook secrets.

Mask phone numbers and emails in debug logs when practical.

---

## 33. File and Folder Style

Recommended structure:

```text
apps/
  web/
    src/
      components/
      features/
      hooks/
      layouts/
      lib/
      pages/
      routes/
      styles/
  api/
    src/
      modules/
      plugins/
      services/
      policies/
      lib/
  worker/
    src/
      jobs/
      processors/
      scheduler/
packages/
  ai/
  config/
  database/
  integrations/
  shared/
  ui/
```

Rules:

- Organise domain code by feature.
- Avoid giant utility folders.
- Keep provider-specific code inside adapters.
- Keep shared schemas in one reusable package.
- Keep migration files committed.

---

## 34. Testing Style

Rules:

- Test user behaviour.
- Use meaningful test names.
- Keep tests deterministic.
- Avoid real external API calls in normal tests.
- Use provider mocks and fixtures.
- Reset database state between integration tests.
- Store stable end-to-end selectors using accessible names or `data-testid` only when necessary.
- Capture trace and screenshot on end-to-end failure.

Example test name:

```text
prevents sending outreach to a lead marked DO_NOT_CONTACT
```

---

## 35. Demo Data Style

Demo data must:

- Look realistic.
- Use fictional businesses.
- Cover multiple cities and categories.
- Cover every website status.
- Cover won, lost, and active deals.
- Cover successful and failed jobs.
- Be clearly labelled as demo data.

Never use real personal information in seed data.

---

## 36. Final Quality Checklist

Before a page is complete, verify:

- Page title and description exist.
- Primary action is clear.
- Loading state exists.
- Empty state exists.
- Error state exists.
- Success feedback exists.
- Form validation is accessible.
- Mobile layout works.
- Keyboard navigation works.
- Destructive actions are confirmed.
- Status is not communicated only by colour.
- API errors are handled.
- No placeholder buttons remain.
- No unsupported AI claim is shown as a fact.
- No integration credential appears in the frontend.
