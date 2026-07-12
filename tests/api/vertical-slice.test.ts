import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../../apps/api/src/app.js";

interface Envelope<T> { data: T }
const prisma = new PrismaClient();
let app: Awaited<ReturnType<typeof buildApp>>;
let cookie = "";
let csrf = "";
let campaignId = "";
let leadId = "";
let draftId = "";
let conversationId = "";
let proposalId = "";

const authHeaders = (): Record<string, string> => ({ cookie, "x-csrf-token": csrf });

beforeAll(async () => {
  await prisma.session.deleteMany();
  await prisma.project.deleteMany();
  await prisma.client.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.user.deleteMany();
  await prisma.appSetting.deleteMany({ where: { key: "onboarding" } });
  app = await buildApp();
});

afterAll(async () => { await app.close(); await prisma.$disconnect(); });

describe("first acquisition vertical slice", () => {
  it("registers the first administrator and issues a protected session", async () => {
    const response = await app.inject({ method: "POST", url: "/api/v1/auth/register", payload: { name: "Demo Owner", email: "owner@example.test", password: "correct-horse-local" } });
    expect(response.statusCode).toBe(201);
    const body = response.json<Envelope<{ csrfToken: string; recoveryKey: string }>>().data;
    expect(body.recoveryKey.length).toBeGreaterThan(20);
    csrf = body.csrfToken;
    cookie = response.cookies.find((value) => value.name === "leadpilot_session")?.value ? `leadpilot_session=${response.cookies.find((value) => value.name === "leadpilot_session")!.value}` : "";
    expect(cookie).toContain("leadpilot_session=");
  });

  it("rejects state changes without the session CSRF token", async () => {
    const response = await app.inject({ method: "PUT", url: "/api/v1/settings/onboarding", headers: { cookie }, payload: {} });
    expect(response.statusCode).toBe(403);
  });

  it("completes onboarding with deterministic sales boundaries", async () => {
    const response = await app.inject({ method: "PUT", url: "/api/v1/settings/onboarding", headers: authHeaders(), payload: { businessName: "Demo Web Studio", ownerName: "Demo Owner", email: "owner@example.test", phone: "+919800001111", city: "Bengaluru", portfolioUrl: "", businessDescription: "Professional local business website design and development.", currency: "INR", timezone: "Asia/Kolkata", minimumProjectPrice: 10000, preferredProjectPrice: 18000, maximumAutomaticDiscount: 5, requiredAdvancePercentage: 50, defaultDeliveryDays: 10, includedRevisions: 2, workingHours: "Monday-Friday 09:30-18:00", aiProvider: "demo", demoMode: true } });
    expect(response.statusCode).toBe(200);
  });

  it("creates a campaign using the PRD lead-volume calculation", async () => {
    const response = await app.inject({ method: "POST", url: "/api/v1/campaigns", headers: authHeaders(), payload: { name: "Bengaluru wellness", city: "Bengaluru", state: "Karnataka", country: "India", categories: ["Dentist", "Salon"], monthlyClientTarget: 3, expectedCloseRate: 0.1, qualificationRate: 0.35, manualLeadQuantity: null, minimumRating: 4, minimumReviewCount: 10, maximumReviewCount: 300, maximumLocations: 2, preferredChannels: ["WHATSAPP", "EMAIL"], minimumLeadScore: 50, dailyContactLimit: 10, includeBrokenWebsites: true } });
    expect(response.statusCode).toBe(201);
    const campaign = response.json<Envelope<{ id: string; calculatedLeadQuantity: number }>>().data;
    campaignId = campaign.id;
    expect(campaign.calculatedLeadQuantity).toBe(86);
  });

  it("creates a persistent campaign run with current dynamic input and a background job", async () => {
    const response = await app.inject({ method: "POST", url: `/api/v1/campaigns/${campaignId}/runs`, headers: authHeaders() });
    expect(response.statusCode).toBe(202);
    const run = response.json<Envelope<{ id: string; inputPayload: string; status: string }>>().data;
    expect(run.status).toBe("QUEUED");
    expect(JSON.parse(run.inputPayload)).toMatchObject({ actorInput: { locationQuery: "Bengaluru, Karnataka, India", searchStringsArray: ["Dentist", "Salon"], maxCrawledPlacesPerSearch: 86 } });
    expect(await prisma.job.count({ where: { campaignRunId: run.id, type: "DEMO_CAMPAIGN_RUN", status: "PENDING" } })).toBe(1);
    expect((await app.inject({ method: "GET", url: `/api/v1/campaign-runs/${run.id}/progress`, headers: { cookie } })).statusCode).toBe(200);
  });

  it("imports at least twenty labelled fictional leads through demo discovery", async () => {
    const response = await app.inject({ method: "POST", url: `/api/v1/leads/campaigns/${campaignId}/demo-discovery`, headers: authHeaders() });
    expect(response.statusCode).toBe(201);
    expect(response.json<Envelope<{ total: number }>>().data.total).toBeGreaterThanOrEqual(20);
    const list = await app.inject({ method: "GET", url: `/api/v1/leads?campaignId=${campaignId}`, headers: { cookie } });
    const leads = list.json<Envelope<{ items: Array<{ id: string; isDemo: boolean }> }>>().data.items;
    expect(leads.every((lead) => lead.isDemo)).toBe(true);
    leadId = leads[0]!.id;
  });

  it("imports mapped CSV rows with validation and duplicate reporting", async () => {
    const csv = "name,type,town,telephone,email\nHarbour Books,Bookshop,Bengaluru,+919811112222,hello@harbour.test\nHarbour Books,Bookshop,Bengaluru,+919811112222,hello@harbour.test\nMissing Category,,Bengaluru,+919811113333,";
    const response = await app.inject({ method: "POST", url: "/api/v1/leads/import/csv", headers: authHeaders(), payload: { campaignId, csv, mapping: { businessName: "name", category: "type", city: "town", phone: "telephone", email: "email" } } });
    expect(response.statusCode).toBe(200);
    const summary = response.json<Envelope<{ imported: number; duplicates: number; errors: unknown[] }>>().data;
    expect(summary).toMatchObject({ imported: 1, duplicates: 1 });
    expect(summary.errors).toHaveLength(1);
  });

  it("groups, merges, and reverses manually entered duplicates without deleting either record", async () => {
    const payload = { campaignId, businessName: "Twin Palm Studio", category: "Photography", city: "Bengaluru", phone: "+919822223333", source: "MANUAL" };
    const first = await app.inject({ method: "POST", url: "/api/v1/leads/manual", headers: authHeaders(), payload });
    const second = await app.inject({ method: "POST", url: "/api/v1/leads/manual", headers: authHeaders(), payload: { ...payload, email: "studio@twinpalm.test" } });
    expect(first.statusCode).toBe(201); expect(second.statusCode).toBe(201);
    const firstId = first.json<Envelope<{ id: string }>>().data.id; const secondId = second.json<Envelope<{ id: string }>>().data.id;
    const scan = await app.inject({ method: "POST", url: "/api/v1/leads/duplicates/scan", headers: authHeaders() });
    const group = scan.json<Envelope<Array<{ id: string; leadIds: string }>>>().data.find((item) => item.leadIds.includes(firstId));
    expect(group).toBeDefined();
    const merged = await app.inject({ method: "POST", url: `/api/v1/leads/duplicates/${group!.id}/merge`, headers: authHeaders(), payload: { winnerId: firstId } });
    const mergeId = merged.json<Envelope<{ id: string }>>().data.id;
    expect((await prisma.lead.findUnique({ where: { id: secondId } }))?.deletedAt).not.toBeNull();
    expect((await app.inject({ method: "POST", url: `/api/v1/leads/merges/${mergeId}/reverse`, headers: authHeaders() })).statusCode).toBe(200);
    expect((await prisma.lead.findUnique({ where: { id: secondId } }))?.deletedAt).toBeNull();
  });

  it("exports lead data as CSV", async () => {
    const response = await app.inject({ method: "GET", url: `/api/v1/leads/export?format=csv&campaignId=${campaignId}`, headers: { cookie } });
    expect(response.statusCode).toBe(200); expect(response.headers["content-type"]).toContain("text/csv"); expect(response.body).toContain("businessName,category,city");
  });

  it("verifies and scores a lead with stored evidence", async () => {
    const verification = await app.inject({ method: "POST", url: `/api/v1/leads/${leadId}/verify-website`, headers: authHeaders() });
    expect(verification.statusCode).toBe(200);
    expect(JSON.parse(verification.json<Envelope<{ evidence: string }>>().data.evidence).length).toBeGreaterThan(0);
    const scoring = await app.inject({ method: "POST", url: `/api/v1/leads/${leadId}/score`, headers: authHeaders() });
    expect(scoring.statusCode).toBe(200);
    expect(scoring.json<Envelope<{ combinedScore: number }>>().data.combinedScore).toBeGreaterThan(0);
  });

  it("generates an evidence-labelled audit and approval-gated outreach", async () => {
    expect((await app.inject({ method: "POST", url: `/api/v1/leads/${leadId}/audit`, headers: authHeaders() })).statusCode).toBe(201);
    const outreach = await app.inject({ method: "POST", url: `/api/v1/leads/${leadId}/outreach`, headers: authHeaders(), payload: { channel: "WHATSAPP", tone: "FRIENDLY" } });
    expect(outreach.statusCode).toBe(201);
    const draft = outreach.json<Envelope<{ id: string; status: string }>>().data;
    draftId = draft.id;
    expect(draft.status).toBe("AWAITING_APPROVAL");
    expect((await app.inject({ method: "POST", url: `/api/v1/leads/${draftId}/mark-sent`, headers: authHeaders() })).statusCode).toBe(409);
    expect((await app.inject({ method: "POST", url: `/api/v1/leads/${draftId}/approve`, headers: authHeaders() })).statusCode).toBe(200);
    expect((await app.inject({ method: "POST", url: `/api/v1/leads/${draftId}/mark-sent`, headers: authHeaders() })).statusCode).toBe(200);
  });

  it("persists CRM changes and database-backed dashboard values", async () => {
    expect((await app.inject({ method: "PATCH", url: `/api/v1/leads/${leadId}/stage`, headers: authHeaders(), payload: { stage: "INTERESTED" } })).statusCode).toBe(200);
    const dashboard = await app.inject({ method: "GET", url: "/api/v1/dashboard", headers: { cookie } });
    expect(dashboard.statusCode).toBe(200);
    const metrics = dashboard.json<Envelope<{ metrics: { leadsDiscovered: number; interestedLeads: number } }>>().data.metrics;
    expect(metrics.leadsDiscovered).toBeGreaterThanOrEqual(20);
    expect(metrics.interestedLeads).toBeGreaterThanOrEqual(1);
  });

  it("records a simulated reply and produces an approval-required sales suggestion", async () => {
    const reply = await app.inject({ method: "POST", url: `/api/v1/conversations/leads/${leadId}/simulate-reply`, headers: authHeaders(), payload: { message: "Can you share pricing and examples?" } });
    expect(reply.statusCode).toBe(201);
    conversationId = reply.json<Envelope<{ id: string }>>().data.id;
    const suggestion = await app.inject({ method: "POST", url: `/api/v1/conversations/${conversationId}/suggest`, headers: authHeaders() });
    expect(suggestion.statusCode).toBe(200);
    expect(suggestion.json<Envelope<{ humanApprovalRequired: boolean }>>().data.humanApprovalRequired).toBe(true);
  });

  it("generates a PDF proposal and transactionally converts acceptance into a project", async () => {
    const response = await app.inject({ method: "POST", url: `/api/v1/proposals/leads/${leadId}`, headers: authHeaders() });
    expect(response.statusCode).toBe(201);
    proposalId = response.json<Envelope<{ id: string; total: number }>>().data.id;
    const pdf = await app.inject({ method: "GET", url: `/api/v1/proposals/${proposalId}/pdf`, headers: { cookie } });
    expect(pdf.statusCode).toBe(200);
    expect(pdf.headers["content-type"]).toContain("application/pdf");
    expect(pdf.rawPayload.subarray(0, 4).toString()).toBe("%PDF");
    const accepted = await app.inject({ method: "POST", url: `/api/v1/proposals/${proposalId}/accept`, headers: authHeaders() });
    expect(accepted.statusCode).toBe(200);
    expect(await prisma.project.count({ where: { proposalId } })).toBe(1);
    expect((await prisma.lead.findUnique({ where: { id: leadId } }))?.pipelineStage).toBe("WON");
  });
});
