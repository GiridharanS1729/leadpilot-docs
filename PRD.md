# LeadPilot Local — Product Requirements Document

## 1. Document Information

| Field | Value |
|---|---|
| Product name | LeadPilot Local |
| Product type | Local-first AI lead generation, outreach, CRM, negotiation, and proposal platform |
| Primary user | Freelance web developer or small web agency |
| Initial platform | Intel-based macOS device |
| Deployment model | Local single-user application with optional external integrations |
| Default timezone | Asia/Kolkata |
| Default currency | INR |
| Status | Full product specification |

---

## 2. Product Summary

LeadPilot Local is a local-first client acquisition platform built for freelance web developers and small agencies.

The user creates a campaign by entering a city, business categories, monthly client target, preferred project price, review limits, and outreach channels. The platform discovers local businesses, identifies businesses that do not have a professional website, verifies their online presence, scores their likelihood of becoming a client, generates personalised audits and outreach messages, tracks conversations, assists negotiation, creates proposals, and converts accepted deals into website projects.

The product must be a complete working application. It must not be limited to a prototype, landing page, mock interface, or basic MVP.

---

## 3. Problem Statement

Freelance web developers often spend more time finding and qualifying clients than building websites.

The current process is fragmented:

1. Search business listings manually.
2. Check whether each business has a website.
3. Verify that the business is independent and active.
4. Find phone, WhatsApp, Instagram, or email contact details.
5. Write personalised outreach messages.
6. Track follow-ups in notes or spreadsheets.
7. Handle pricing discussions manually.
8. Create quotations and proposals separately.
9. Transfer accepted clients into another project tracker.

This causes inconsistent outreach, missed follow-ups, poor lead quality, repeated work, and unreliable monthly revenue.

LeadPilot Local combines the complete workflow in one local application.

---

## 4. Product Vision

Create a reliable AI sales copilot that helps a freelance web developer move from a monthly client target to qualified leads, conversations, proposals, and completed website projects.

The platform should automate repetitive work while keeping the user in control of sensitive actions such as first-contact outreach, pricing commitments, discounts, delivery promises, and legal agreements.

---

## 5. Product Goals

### 5.1 Primary goals

- Convert a monthly client target into a practical lead-generation plan.
- Discover relevant local businesses within selected cities and categories.
- Identify businesses with no website, a broken website, or a weak website.
- Rank leads using transparent rules and optional AI analysis.
- Generate personalised outreach content for multiple channels.
- Maintain a complete CRM pipeline.
- Assist with sales conversations and objections.
- Enforce minimum pricing and negotiation limits.
- Generate professional PDF proposals.
- Convert won deals into projects.
- Track campaign, funnel, revenue, and conversion analytics.
- Run locally without requiring paid cloud infrastructure.

### 5.2 Secondary goals

- Support multiple AI providers.
- Support live integrations and a complete demo mode.
- Support local backups and restores.
- Allow export to CSV, JSON, PDF, and ICS.
- Provide optional n8n integration without depending on it.

---

## 6. Non-Goals

The first complete version will not:

- Perform unrestricted mass cold messaging.
- Use fragile Instagram browser automation.
- Implement automated robocalling.
- Replace the user for final commercial decisions.
- Promise that scraped information is always correct.
- Operate as a multi-tenant public SaaS.
- Require Docker to run locally.
- Require Redis for the job queue.
- Depend on n8n for core product functionality.

---

## 7. Target Users

### 7.1 Primary persona: freelance web developer

**Profile**

- Works independently.
- Builds one-page and multi-page websites.
- Needs a predictable flow of local clients.
- Uses WhatsApp, Instagram, email, and phone calls.
- Has limited budget for tools.
- Wants automation but needs control over outreach and pricing.

**Main needs**

- Find good leads quickly.
- Avoid contacting businesses that already have professional websites.
- Send relevant messages instead of generic templates.
- Track replies and follow-ups.
- Avoid accepting low-value or unclear projects.
- Create proposals quickly.

### 7.2 Secondary persona: small web agency

**Profile**

- One to five team members.
- Handles several campaigns and clients.
- Needs repeatable lead-generation and proposal workflows.

The initial release remains single-user but the architecture should avoid blocking future team support.

---

## 8. Core User Journey

```text
Create account
    ↓
Complete onboarding
    ↓
Configure service packages and negotiation rules
    ↓
Create campaign
    ↓
Enter city, categories, and monthly target
    ↓
Calculate required raw leads and contacts
    ↓
Run lead discovery
    ↓
Import and deduplicate businesses
    ↓
Verify website status
    ↓
Score and qualify leads
    ↓
Generate website audit
    ↓
Generate outreach message
    ↓
Review and approve first contact
    ↓
Record or send contact
    ↓
Receive or enter reply
    ↓
Classify reply and generate response suggestion
    ↓
Move lead through CRM pipeline
    ↓
Generate and send proposal
    ↓
Mark proposal accepted
    ↓
Convert lead into client and project
    ↓
Track delivery and revenue
```

---

## 9. Functional Requirements

## 9.1 Authentication and onboarding

The application must support:

- First-time admin registration.
- Login and logout.
- Change password.
- Session persistence.
- Password recovery using a local recovery key.
- Protected frontend routes.
- Secure HTTP-only authentication cookies.
- CSRF protection.
- Login rate limiting.
- Automatic session expiry.

Onboarding must collect:

- Freelancer or agency name.
- Owner name.
- Email.
- Phone.
- City.
- Portfolio URL.
- Business description.
- Currency.
- Timezone.
- Minimum project price.
- Preferred project price.
- Maximum automatic discount.
- Required advance percentage.
- Default delivery period.
- Included revisions.
- Working hours.
- AI provider.
- Optional integration credentials.

The user must be able to skip integrations and use demo mode.

---

## 9.2 Dashboard

The dashboard must display data from the database, not hard-coded values.

Required metrics:

- Monthly client target.
- Clients won.
- Remaining target.
- Leads discovered.
- Qualified leads.
- Leads contacted.
- Replies received.
- Interested leads.
- Meetings scheduled.
- Proposals sent.
- Deals won.
- Deals lost.
- Expected revenue.
- Confirmed revenue.
- Conversion rate.
- Reply rate.
- Average deal value.
- Follow-ups due today.
- Failed automation jobs.

Required visualisations:

- Monthly progress chart.
- Funnel chart.
- Lead source chart.
- Category performance chart.
- City performance chart.
- Revenue chart.
- Recent activity feed.
- High-priority lead list.
- Upcoming follow-ups.

---

## 9.3 Campaign management

The user must be able to:

- Create a campaign.
- Edit a campaign.
- Duplicate a campaign.
- Pause and resume a campaign.
- Archive a campaign.
- Delete a campaign with confirmation.
- Configure an optional schedule.

Campaign fields:

- Campaign name.
- City.
- State.
- Country.
- Business categories.
- Monthly client target.
- Expected contact-to-client conversion rate.
- Qualification rate.
- Calculated lead quantity.
- Manual lead quantity override.
- Minimum rating.
- Minimum review count.
- Maximum review count.
- Maximum business locations.
- Preferred contact channels.
- Minimum lead score.
- Preferred service package.
- Daily contact limit.
- Excluded categories.
- Excluded keywords.
- Include broken websites option.
- Start date.
- End date.
- Auto-run schedule.

Calculation:

```text
requiredContacts = targetClients / expectedCloseRate
requiredRawLeads = requiredContacts / qualificationRate
```

The interface must clearly show assumptions and allow manual override.

---

## 9.4 Lead discovery

The platform must support:

- Apify Actor execution.
- Configurable Actor ID.
- Configurable Actor input template.
- Configurable output field mapping.
- Start, monitor, cancel, and retry Actor runs.
- Poll run status.
- Import Actor datasets.
- Store run IDs and run metadata.
- Store usage information when available.
- Store raw source JSON.
- Manual lead entry.
- CSV lead import.
- Demo lead discovery without API keys.

Lead fields:

- Business name.
- Business category.
- Description.
- Phone.
- WhatsApp number.
- Email.
- Instagram URL.
- Facebook URL.
- LinkedIn URL.
- Listing URL.
- Address.
- Locality.
- City.
- State.
- Postal code.
- Country.
- Latitude.
- Longitude.
- Rating.
- Review count.
- Opening hours.
- Website URL.
- Business status.
- Number of locations.
- Owner name.
- Source.
- Source URL.
- Source record ID.
- Raw source data.
- Date discovered.

---

## 9.5 Lead deduplication

Deduplication must use:

- Normalised business name.
- Phone number.
- Address.
- Geographic proximity.
- Email.
- Website domain.
- Source record ID.

The application must provide:

- Automatic duplicate grouping.
- Suggested merge winner.
- Manual merge.
- Keep-both option.
- Ignore-duplicate option.
- Merge history.
- Reversible merge operation.

Potential duplicates must never be silently deleted.

---

## 9.6 Website verification

The website verification engine must not depend only on the website field returned by the lead source.

Checks must include:

- URL validation.
- DNS resolution.
- HTTP and HTTPS requests.
- Redirect handling.
- Response status.
- Timeout detection.
- SSL error detection.
- Parked-domain detection.
- Expired or inactive-domain indicators.
- Social profile detection.
- Directory and marketplace detection.
- Link-in-bio detection.
- Page title and metadata analysis.
- Business name matching.
- HTTPS availability.
- Responsive metadata indicators.
- Contact information presence.
- Call-to-action presence.
- Location or map information presence.
- Outdated-site indicators.
- Basic form detection.

Supported website statuses:

```text
NO_WEBSITE
BROKEN_WEBSITE
SOCIAL_ONLY
DIRECTORY_ONLY
PARKED_DOMAIN
UNRELATED_WEBSITE
OUTDATED_WEBSITE
BASIC_WEBSITE
PROFESSIONAL_WEBSITE
UNKNOWN
```

Store:

- Website status.
- Confidence score.
- Evidence.
- HTTP status.
- Final URL.
- Domain.
- Response time.
- Screenshot path or URL when available.
- Verification timestamp.
- Error details.

The user must be able to correct the result manually.

---

## 9.7 Lead scoring and qualification

The platform must provide:

- Transparent rules-based score.
- Optional AI score.
- Combined score.
- Confidence score.
- Score breakdown.
- Explanation.
- Recommended service package.
- Estimated budget range.
- Recommended contact channel.
- Recommended contact time.
- Buying-intent signals.
- Risk indicators.

Default score rules:

| Condition | Score |
|---|---:|
| No website | +25 |
| Broken website | +20 |
| Social-only presence | +15 |
| Directory-only presence | +12 |
| 20–300 reviews | +10 |
| Recent activity | +8 |
| Phone available | +7 |
| WhatsApp available | +6 |
| Instagram available | +5 |
| Owner name available | +6 |
| One or two locations | +8 |
| High rating | +5 |
| Clear service business | +5 |
| Professional website found | -40 |
| Franchise or chain | -50 |
| Permanently closed | -100 |
| Invalid contact information | -20 |

All AI responses must use structured JSON and schema validation.

---

## 9.8 Lead list and saved views

Required lead-table capabilities:

- Pagination.
- Sorting.
- Search.
- Filters.
- Column visibility.
- Bulk selection.
- Saved views.
- CSV and JSON export.
- Bulk status update.
- Bulk website verification.
- Bulk lead scoring.
- Bulk audit generation.
- Bulk archive.
- Table view.
- Card view.

Required filters:

- Campaign.
- City.
- Category.
- Lead score.
- Website status.
- Rating.
- Review count.
- Contact availability.
- Pipeline stage.
- Last contacted date.
- Follow-up date.
- Source.
- Service package.
- Tags.

---

## 9.9 Lead detail page

The lead detail page must show:

- Business profile.
- Contact details.
- Map link.
- Source information.
- Website verification report.
- Lead score breakdown.
- AI opportunity analysis.
- Recommended package.
- Estimated project price.
- Outreach history.
- Conversation history.
- Notes.
- Tasks.
- Follow-ups.
- Proposals.
- Activity timeline.
- Raw source data.
- Integration logs.

Required actions:

- Verify website.
- Rescore lead.
- Generate audit.
- Generate outreach.
- Open WhatsApp.
- Open Instagram.
- Send email.
- Start call.
- Add call notes.
- Schedule follow-up.
- Generate proposal.
- Mark won.
- Mark lost.
- Archive.

---

## 9.10 Personalised website audit

Each qualified lead can have a website opportunity report containing:

- Business overview.
- Current online presence.
- Sources checked.
- Website status.
- Problems found.
- Missed opportunities.
- Recommended pages.
- Recommended features.
- Mobile recommendations.
- Local SEO recommendations.
- Suggested calls to action.
- Suggested package.
- Estimated price.
- Estimated delivery time.
- Personalisation evidence.
- Confidence score.

The application must not invent business facts. Recommendations must be labelled as recommendations.

---

## 9.11 Outreach management

Supported channels:

- WhatsApp.
- Instagram.
- Email.
- Phone.
- Manual contact.
- Other.

First-contact messages must enter an approval queue.

The user must be able to:

- Review.
- Edit.
- Approve.
- Reject.
- Regenerate.
- Copy.
- Schedule.
- Open the destination channel.
- Mark manually sent.
- Send through configured providers when allowed.

Consent states:

```text
UNKNOWN
NOT_CONTACTED
USER_APPROVED_CONTACT
CONTACTED
REPLIED
OPTED_IN
OPTED_OUT
DO_NOT_CONTACT
```

No additional outreach may be sent to `OPTED_OUT` or `DO_NOT_CONTACT` leads.

---

## 9.12 Message generation

The AI must generate channel-specific content.

### WhatsApp

- Short and natural.
- Personalised business observation.
- Clear benefit.
- Low-pressure call to action.
- No fake urgency.
- No exaggerated claim.

### Instagram

- Shorter and more conversational.
- Suitable for direct messages.
- Easy to copy and send manually.

### Email

- Subject.
- Plain-text body.
- HTML body.
- Signature.
- Opt-out sentence where needed.

### Cold-call script

- Permission-based opening.
- Relevant business observation.
- Value statement.
- Discovery questions.
- Objection responses.
- Close.
- Voicemail version.

Tone options:

- Professional.
- Friendly.
- Direct.
- Consultative.
- Short.

Generated versions must be stored.

---

## 9.13 WhatsApp and UltraMsg

UltraMsg is optional.

Required configuration:

- Instance ID.
- Token.
- Base URL.
- Default country code.
- Webhook secret.
- Sending enabled flag.
- Daily sending limit.

Required features:

- Send text message.
- Receive webhook.
- Validate webhook secret.
- Store inbound messages.
- Store outbound messages.
- Store delivery and failure status.
- Retry transient failures.
- Store media metadata.
- Preserve conversation threading.
- Respect opt-out status.

When UltraMsg is not configured:

- Generate `wa.me` links.
- Provide copy-message action.
- Allow manual sent confirmation.

Secrets must never reach the frontend.

---

## 9.14 Instagram workflow

The application must:

- Open the Instagram profile.
- Copy generated DM text.
- Record the message as manually sent.
- Allow manual reply entry.
- Provide an adapter interface for future official integrations.

The application must not automate login or scrape credentials.

---

## 9.15 Email integration

SMTP settings:

- Host.
- Port.
- Secure mode.
- Username.
- Password.
- From name.
- From email.
- Reply-to email.

Required features:

- Test connection.
- Send plain-text email.
- Send HTML email.
- Store sent email.
- Record failure.
- Retry transient failure.
- Email templates.
- Signature.
- Opt-out handling.

---

## 9.16 Call management

The platform must provide:

- Click-to-call links.
- AI-generated call scripts.
- Call status.
- Start and end time.
- Duration.
- Outcome.
- Notes.
- Next action.
- Follow-up date.
- AI call summary from notes.
- Objection tags.
- Interest level.

Automated robocalling is excluded.

---

## 9.17 Unified conversation inbox

The inbox must support:

- WhatsApp messages.
- Email messages.
- Manually recorded Instagram messages.
- Call notes.
- Internal notes.

Features:

- Conversation list.
- Unread state.
- Search.
- Channel filter.
- Lead filter.
- Thread view.
- Attachment metadata.
- AI summary.
- Sentiment.
- Intent classification.
- Buying stage.
- Suggested reply.
- Regenerate reply.
- Approve and send.
- Schedule response.
- Resolve conversation.
- Escalate for manual review.

Intent classes:

```text
NOT_INTERESTED
ASKING_PRICE
ASKING_PORTFOLIO
ASKING_FEATURES
ASKING_TIMELINE
ASKING_MEETING
INTERESTED
NEGOTIATING
OBJECTION
FOLLOW_UP_LATER
WRONG_CONTACT
OPT_OUT
UNKNOWN
```

---

## 9.18 AI sales assistant

The AI sales assistant may:

- Understand replies.
- Ask discovery questions.
- Explain service packages.
- Recommend a package.
- Handle common objections.
- Discuss normal timelines.
- Share portfolio links.
- Suggest meetings.
- Request business requirements.
- Create follow-ups.
- Summarise conversations.

Every generated sales response must include:

- Confidence.
- Classified intent.
- Recommended action.
- Human approval requirement.
- Reason.

---

## 9.19 Negotiation engine

Default rules:

```json
{
  "currency": "INR",
  "minimumProjectPrice": 10000,
  "preferredProjectPrice": 18000,
  "maximumAutomaticDiscountPercent": 5,
  "minimumAdvancePercent": 50,
  "includedRevisions": 2,
  "minimumDeliveryDays": 7,
  "maximumPaymentMilestones": 3,
  "requireApprovalForCustomFeatures": true,
  "requireApprovalBelowMinimumPrice": true,
  "requireApprovalForRushDelivery": true,
  "requireApprovalForRefundPromises": true
}
```

The AI may:

- Explain pricing.
- Recommend packages.
- Suggest payment milestones.
- Offer only permitted discounts.
- Explain delivery timelines.

Human approval is mandatory before:

- Quoting below the minimum price.
- Exceeding the maximum discount.
- Offering unlimited revisions.
- Promising refunds.
- Adding unpriced custom functionality.
- Reducing the advance requirement.
- Promising rush delivery.
- Agreeing to legal terms.
- Making performance guarantees.

Restricted actions must create an approval request.

---

## 9.20 Service packages

Seed three editable packages.

### Starter Website

- Default price: ₹10,000.
- One-page responsive website.
- Services.
- About.
- Contact.
- WhatsApp button.
- Google Maps.
- Basic SEO.
- One revision round.
- Seven-day delivery.

### Business Website

- Default price: ₹18,000.
- Up to five pages.
- Gallery.
- Testimonials.
- Contact form.
- WhatsApp.
- Maps.
- Basic local SEO.
- Analytics.
- Two revision rounds.
- Ten-day delivery.

### Growth Website

- Default price: ₹30,000.
- Up to ten pages.
- Product or service catalogue.
- Booking or enquiry workflow.
- Advanced forms.
- Analytics.
- SEO setup.
- Three revision rounds.
- Fourteen-day delivery.

All packages must be editable.

---

## 9.21 CRM pipeline

Default stages:

```text
NEW
QUALIFIED
AUDIT_READY
CONTACT_APPROVAL
CONTACTED
REPLIED
INTERESTED
DISCOVERY
MEETING_SCHEDULED
PROPOSAL_DRAFT
PROPOSAL_SENT
NEGOTIATION
WON
LOST
FOLLOW_UP_LATER
DO_NOT_CONTACT
ARCHIVED
```

Required features:

- Kanban view.
- Drag-and-drop stages.
- Table view.
- Stage history.
- Time in stage.
- Lost reason.
- Won value.
- Expected value.
- Probability.
- Next action.
- Follow-up date.

---

## 9.22 Tasks, follow-ups, and calendar

Tasks must support:

- Title.
- Description.
- Related lead.
- Related campaign.
- Related proposal.
- Priority.
- Due date.
- Reminder.
- Recurrence.
- Completion status.

Follow-up automation triggers:

- No reply after first contact.
- Follow-up at a requested date.
- Proposal reminder.
- Meeting reminder.
- Payment reminder.
- Project onboarding reminder.

Follow-ups must respect:

- Daily limits.
- Working hours.
- Timezone.
- Opt-out status.
- Maximum follow-up count.

Calendar views:

- Month.
- Week.
- Agenda.

Calendar data:

- Meetings.
- Calls.
- Follow-ups.
- Proposal deadlines.
- Project deadlines.

Exports:

- ICS file.
- Google Calendar URL.

---

## 9.23 Proposal generator

Proposal fields:

- Proposal number.
- Client.
- Business.
- Prepared date.
- Expiry date.
- Executive summary.
- Current situation.
- Recommended solution.
- Scope.
- Pages.
- Features.
- Deliverables.
- Exclusions.
- Timeline.
- Milestones.
- Price.
- Discount.
- Tax.
- Advance amount.
- Payment schedule.
- Revision terms.
- Support terms.
- Hosting and domain terms.
- Client responsibilities.
- Acceptance section.
- Notes.

Required features:

- Proposal templates.
- Live preview.
- PDF generation.
- Local PDF storage.
- Download.
- Email sending.
- Version history.
- Duplicate proposal.
- Status tracking.
- Convert accepted proposal to project.

Proposal statuses:

```text
DRAFT
SENT
VIEWED
ACCEPTED
REJECTED
EXPIRED
```

PDF directory:

```text
storage/proposals/
```

---

## 9.24 Client and project management

When a deal is won, create:

- Client record.
- Project record.
- Onboarding checklist.
- Requirement collection tasks.
- Payment milestones.
- Delivery milestones.

Project fields:

- Project name.
- Client.
- Package.
- Scope.
- Start date.
- Due date.
- Status.
- Price.
- Advance.
- Amount paid.
- Balance.
- Domain status.
- Hosting status.
- Content status.
- Design status.
- Development status.
- Review status.
- Deployment status.
- Maintenance status.

Project stages:

```text
ONBOARDING
WAITING_FOR_CONTENT
PLANNING
DESIGN
DEVELOPMENT
CLIENT_REVIEW
REVISION
READY_TO_LAUNCH
DEPLOYED
MAINTENANCE
COMPLETED
CANCELLED
```

---

## 9.25 Analytics

### Funnel analytics

- Leads discovered.
- Qualified.
- Contacted.
- Replied.
- Interested.
- Meeting.
- Proposal.
- Won.
- Lost.

### Performance analytics

- Conversion by category.
- Conversion by city.
- Conversion by source.
- Reply rate by channel.
- Reply rate by message style.
- Average response time.
- Average sales cycle.
- Average deal value.
- Monthly revenue.
- Revenue by package.
- Loss reasons.
- Best contact time.
- Best campaign.
- AI usage.
- Apify usage.
- Message volume.
- Failed-job rate.

Analytics must support:

- Date filters.
- Campaign filters.
- CSV export.
- JSON export.

---

## 9.26 Notifications and audit log

Notifications:

- Scrape complete.
- Scrape failed.
- High-quality lead discovered.
- Reply received.
- Follow-up due.
- Proposal accepted.
- Proposal expired.
- Integration failed.
- Job permanently failed.
- Monthly target reached.

Audit events:

- Login.
- Settings change.
- Lead import.
- Scraping run.
- Website verification.
- AI generation.
- Message approval.
- Message send.
- Reply receive.
- Pipeline-stage change.
- Proposal change.
- Deal won or lost.
- Integration failure.
- Data export.
- Data deletion.

Audit fields:

- Timestamp.
- Action.
- Entity.
- Entity ID.
- Before state.
- After state.
- User.
- IP when available.
- Metadata.

---

## 9.27 Settings

Settings sections:

### General

- Business information.
- Currency.
- Timezone.
- Date format.
- Working hours.
- Theme.

### AI

- Provider.
- Model.
- Base URL.
- API key.
- Temperature.
- Maximum tokens.
- Timeout.
- Connection test.
- Per-feature model selection.

### Apify

- API token.
- Actor ID.
- Actor input template.
- Field mapping.
- Polling interval.
- Usage limit.
- Connection test.

### WhatsApp

- UltraMsg credentials.
- Manual mode.
- Daily limit.
- Working hours.
- Webhook secret.
- Connection test.

### Email

- SMTP credentials.
- Signature.
- Test email.

### Sales rules

- Prices.
- Packages.
- Discounts.
- Advance requirement.
- Delivery days.
- Revisions.
- Follow-up limits.

### Data

- Database export.
- Backup.
- Restore.
- Demo-data reset.
- Delete all data.

### Developer

- API logs.
- Job queue.
- Webhooks.
- Environment status.
- Database status.
- AI request logs.
- Integration health.

Credentials must be encrypted at rest.

---

## 10. Technical Architecture

## 10.1 Monorepo

```text
leadpilot-local/
├── apps/
│   ├── web/
│   ├── api/
│   └── worker/
├── packages/
│   ├── database/
│   ├── shared/
│   ├── ai/
│   ├── integrations/
│   ├── ui/
│   └── config/
├── prisma/
├── scripts/
├── storage/
│   ├── proposals/
│   ├── exports/
│   └── logs/
├── tests/
├── .env.example
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

## 10.2 Frontend

- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- React Router.
- TanStack Query.
- React Hook Form.
- Zod.
- Recharts.
- Lucide React.
- Sonner.

## 10.3 Backend

- Node.js.
- TypeScript.
- Fastify.
- Zod.
- Prisma.
- SQLite.
- JWT in HTTP-only cookie.
- Argon2.
- Pino.

## 10.4 Worker and jobs

Use a SQLite-backed job queue.

Job fields:

- Type.
- Payload.
- Status.
- Priority.
- Attempts.
- Maximum attempts.
- Scheduled time.
- Started time.
- Completed time.
- Error.
- Lock owner.
- Lock expiration.

Job capabilities:

- Retry with exponential backoff.
- Concurrency control.
- Dead-letter state.
- Manual retry.
- Cancel.
- Worker heartbeat.
- Job logs.

## 10.5 PDF generation

Use HTML templates and Playwright PDF generation.

## 10.6 AI providers

Create a common provider interface supporting:

- Ollama.
- Gemini.
- OpenAI-compatible APIs.

Each AI call must:

- Use versioned prompts.
- Request structured JSON when applicable.
- Validate with Zod.
- Retry invalid output once.
- Record provider, model, latency, and usage.
- Support timeout and cancellation.
- Provide deterministic fallback.

---

## 11. Database Requirements

Required models include:

- User.
- Session.
- AppSetting.
- IntegrationCredential.
- Campaign.
- CampaignCategory.
- ScrapeRun.
- RawLead.
- Lead.
- LeadSource.
- LeadContact.
- LeadWebsiteCheck.
- LeadScore.
- LeadTag.
- DuplicateGroup.
- LeadMerge.
- WebsiteAudit.
- OutreachTemplate.
- OutreachDraft.
- OutreachApproval.
- Conversation.
- Message.
- MessageAttachment.
- CallLog.
- ConsentRecord.
- FollowUp.
- Task.
- CalendarEvent.
- PipelineStageHistory.
- ServicePackage.
- NegotiationRule.
- NegotiationApproval.
- Proposal.
- ProposalVersion.
- ProposalItem.
- Client.
- Project.
- ProjectMilestone.
- PaymentMilestone.
- ActivityLog.
- Notification.
- Job.
- AiRequestLog.
- IntegrationLog.
- WebhookEvent.
- ExportJob.
- BackupRecord.

All models must use suitable:

- Timestamps.
- Indexes.
- Unique constraints.
- Foreign keys.
- Soft deletion.
- Cascade behaviour.

---

## 12. API Requirements

API prefix:

```text
/api/v1
```

Modules:

- Auth.
- Dashboard.
- Campaigns.
- Leads.
- Lead imports.
- Scrape runs.
- Website checks.
- Lead scoring.
- Audits.
- Outreach.
- Approvals.
- Conversations.
- Messages.
- Calls.
- Follow-ups.
- Tasks.
- Calendar.
- Packages.
- Negotiation.
- Proposals.
- Clients.
- Projects.
- Analytics.
- Notifications.
- Settings.
- Integrations.
- Jobs.
- Logs.
- Exports.
- Backups.
- Webhooks.

Every endpoint must include:

- Authentication where required.
- Zod validation.
- Consistent error format.
- Request ID.
- Logging.
- Pagination where required.
- Filtering and sorting where required.
- Rate limiting where required.
- OpenAPI documentation.

Swagger UI must be included.

---

## 13. Security Requirements

The application must implement:

- Input validation.
- Output encoding.
- CSRF protection.
- Secure cookies.
- Password hashing.
- Credential encryption.
- Secure HTTP headers.
- Rate limiting.
- Request-size limits.
- File validation.
- API timeout handling.
- Webhook validation.
- Sanitised generated HTML.
- API-key masking in logs.
- Sensitive-field redaction.
- Backup safety.

Website verification must include SSRF protection:

- Block localhost.
- Block private IP ranges.
- Block link-local ranges.
- Block cloud metadata endpoints.
- Block unsupported protocols.
- Revalidate addresses after redirects.
- Limit redirects.
- Limit response size.
- Never execute scraped JavaScript.

---

## 14. Demo Mode

Demo mode must work without API keys.

Required demo data:

- Sample campaigns.
- At least twenty realistic leads.
- Multiple website statuses.
- Website verification reports.
- Conversations.
- Proposals.
- Projects.
- Analytics.
- Simulated Apify run.
- Simulated AI output.
- Simulated UltraMsg webhook.
- Simulated reply flow.

Demo data must be clearly labelled.

---

## 15. Import, Export, Backup, and Restore

Supported imports:

- CSV leads.
- Full application backup.

Supported exports:

- CSV leads.
- JSON leads.
- Campaign export.
- Analytics export.
- Proposal PDF.
- Full application backup.
- Calendar ICS.

CSV import must include:

- Column mapping.
- Preview.
- Validation.
- Duplicate detection.
- Import summary.
- Error report.

Backup and restore must:

- Include database and local files.
- Validate version compatibility.
- Create a safety backup before restore.
- Record backup history.

---

## 16. Non-Functional Requirements

### 16.1 Performance

- Use database indexes.
- Use pagination.
- Lazy-load routes.
- Debounce search.
- Cancel stale requests.
- Cache server data.
- Limit website-check concurrency.
- Batch jobs.
- Avoid loading complete datasets into memory.

### 16.2 Reliability

- One integration failure must not crash the application.
- Background jobs must be retryable.
- Failed jobs must be visible.
- Data-changing actions must be transactional when required.
- Network operations must have timeouts.

### 16.3 Accessibility

- Keyboard navigation.
- Visible focus states.
- Proper labels.
- Semantic HTML.
- Sufficient contrast.
- Accessible dialogs.
- Screen-reader-friendly error messages.

### 16.4 Responsiveness

The application must support:

- Desktop.
- Laptop.
- Tablet.
- Mobile browser.

Data-heavy screens may use responsive tables, card views, and horizontal scrolling where appropriate.

---

## 17. Local Installation Requirements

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

`pnpm setup` must:

1. Validate the Node.js version.
2. Create `.env` from `.env.example` when missing.
3. Create storage directories.
4. Generate Prisma client.
5. Run migrations.
6. Seed defaults.
7. Create or guide first admin setup.
8. Print local URLs.

Default URLs:

```text
Frontend: http://localhost:5173
Backend:  http://localhost:4000
```

Docker may be optional but must not be required.

---

## 18. Testing Requirements

Testing stack:

- Vitest.
- React Testing Library.
- Fastify inject.
- Playwright.

Required test areas:

- Authentication.
- Campaign calculations.
- Lead deduplication.
- Website classification.
- Lead scoring.
- Consent enforcement.
- Message approval.
- Negotiation restrictions.
- Proposal totals.
- Pipeline updates.
- Worker retries.
- API validation.
- CSV mapping.
- Backup and restore.

Required end-to-end journey:

1. Register.
2. Log in.
3. Complete onboarding.
4. Create campaign.
5. Run demo discovery.
6. View imported leads.
7. Verify website.
8. Score lead.
9. Generate audit.
10. Generate outreach.
11. Approve outreach.
12. Record it sent.
13. Simulate reply.
14. Generate suggested response.
15. Move lead through pipeline.
16. Generate proposal.
17. Download proposal PDF.
18. Accept proposal.
19. Convert lead into project.
20. Verify dashboard analytics.

---

## 19. Acceptance Criteria

The product is complete only when:

- Installation succeeds.
- Local setup succeeds.
- Frontend, API, and worker start.
- Registration and login work.
- Onboarding works.
- Campaign creation works.
- Lead calculations work.
- Demo discovery works.
- Apify integration works when configured.
- Leads import correctly.
- Deduplication works.
- Website verification works.
- Lead scoring works.
- Audit generation works.
- Outreach generation works.
- Approval rules work.
- Manual WhatsApp and Instagram flows work.
- UltraMsg works when configured.
- SMTP works when configured.
- Inbox works.
- Reply suggestions work.
- Negotiation limits are enforced.
- Follow-ups work.
- CRM stages work.
- Proposal PDFs work.
- Accepted proposals create projects.
- Dashboard analytics use real data.
- Backup and restore work.
- Demo data reset works.
- Responsive UI works.
- Unit tests pass.
- Integration tests pass.
- End-to-end tests pass.
- Linting passes.
- Type checking passes.
- Production build succeeds.
- No required button is non-functional.
- No unfinished placeholder features remain.
- Secrets are not committed.
- README instructions match the implementation.

---

## 20. Success Metrics

The product should measure:

- Time required to discover and qualify 100 leads.
- Percentage of imported leads successfully verified.
- Percentage of leads with complete contact data.
- Outreach approval rate.
- Reply rate.
- Interested-lead rate.
- Proposal conversion rate.
- Client conversion rate.
- Average deal value.
- Monthly revenue.
- Average sales cycle.
- Follow-up completion rate.
- Failed-job rate.
- AI output validation success rate.

---

## 21. Future Enhancements

Possible later additions:

- Multi-user agency workspace.
- Role-based permissions.
- Official WhatsApp Business Platform integration.
- Official Instagram messaging integrations.
- Telephony provider integration.
- Automatic website mock-up generation.
- Client portal.
- E-signature integration.
- Payment-gateway integration.
- Recurring maintenance billing.
- Mobile application.
- Cloud deployment mode.
- Template marketplace.
- Team assignment and performance analytics.

---

## 22. Fresh Live Campaign Data

When `DEMO_MODE=false`, every campaign execution must create a new persistent campaign run and start a new Apify Actor run using the campaign's current location, categories, filters, and requested lead count. An HTTP request may only create and enqueue the run; the persistent worker performs scraping, polling, dataset retrieval, import, deduplication, live website verification, scoring, audit generation, and statistics updates.

Campaign run statuses are `QUEUED`, `STARTING`, `SCRAPING`, `FETCHING_DATASET`, `IMPORTING`, `DEDUPLICATING`, `VERIFYING_WEBSITES`, `SCORING`, `GENERATING_AUDITS`, `COMPLETED`, `PARTIALLY_COMPLETED`, `FAILED`, and `CANCELLED`. Runs must retain Actor input, Actor and dataset IDs, timestamps, record counters, errors, retries, usage, logs, raw records, and historical lead source snapshots. Dataset IDs must never be imported twice.

The Apify Actor ID, input template, category field, city field, maximum-result field, dataset mappings, and contact mappings must be configurable. The API must provide campaign run creation/list, run detail, cancel, retry, logs, and progress endpoints. The UI must display database-backed stage, percentage, fetched and processed records, duplicates, websites checked, qualified leads, failed records, elapsed time, and latest activity using polling or server-sent events; simulated progress is prohibited.

Live mode must never use hard-coded businesses, seeded lead JSON, cached datasets presented as fresh, mock provider success, fixed analytics, static verification, prewritten AI output, simulated conversations, or frontend-only actions. Provider failure must remain visible and retryable. Demo behavior is permitted only when `DEMO_MODE=true`, must be clearly labelled fictional, and must not silently call paid services.

Freshness timestamps must be retained for source discovery/fetch, website verification, scoring, audit generation, contact, and refresh. Default stale periods are 30 days for source data, 7 days for website verification and scoring, and 14 days for AI audits. Refresh, reverify, rescore, regenerate, and rerun actions create new historical records rather than overwriting evidence.
