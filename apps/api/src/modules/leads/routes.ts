import { prisma } from "@leadpilot/database";
import { generateOutreachSchema, scoreLead, updateStageSchema } from "@leadpilot/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { demoBusinesses } from "./demo-data.js";

const idParams = z.object({ id: z.string().min(1) });

export async function leadRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.post("/campaigns/:id/demo-discovery", async (request, reply) => {
    const params = idParams.safeParse(request.params);
    if (!params.success) return fail(reply, request, 400, "VALIDATION_ERROR", "A campaign ID is required.");
    const campaign = await prisma.campaign.findUnique({ where: { id: params.data.id }, include: { categories: true } });
    if (!campaign) return fail(reply, request, 404, "CAMPAIGN_NOT_FOUND", "The campaign could not be found.");
    const run = await prisma.scrapeRun.create({ data: { campaignId: campaign.id, provider: "DEMO", status: "SUCCEEDED", input: JSON.stringify({ city: campaign.city, categories: campaign.categories }), startedAt: new Date(), completedAt: new Date(), metadata: JSON.stringify({ demo: true, records: demoBusinesses.length }) } });
    const existing = await prisma.lead.count({ where: { campaignId: campaign.id } });
    if (existing === 0) {
      await prisma.$transaction(demoBusinesses.map(([businessName, category, websiteStatus], index) => prisma.lead.create({ data: {
        campaignId: campaign.id, businessName, normalizedName: businessName.toLowerCase().replace(/[^a-z0-9]/g, ""), category,
        description: `Fictional ${category.toLowerCase()} business used in LeadPilot demo mode.`, phone: `+91980000${String(index + 1).padStart(4, "0")}`,
        whatsapp: index % 3 === 0 ? `+91980000${String(index + 1).padStart(4, "0")}` : null,
        email: index % 2 === 0 ? `hello${index + 1}@example.test` : null, instagramUrl: index % 3 === 1 ? `https://instagram.com/demo_business_${index + 1}` : null,
        address: `${20 + index}, Demo Market Road`, city: campaign.city, state: campaign.state, country: campaign.country,
        rating: 3.8 + (index % 11) / 10, reviewCount: 12 + index * 11, websiteUrl: ["NO_WEBSITE", "SOCIAL_ONLY", "DIRECTORY_ONLY"].includes(websiteStatus) ? null : `https://demo-${index + 1}.example.test`,
        websiteStatus, source: "DEMO", sourceRecordId: `${campaign.id}-${index + 1}`, rawSourceData: JSON.stringify({ demo: true, runId: run.id }), isDemo: true
      } })));
    }
    await prisma.notification.create({ data: { type: "SCRAPE_COMPLETE", title: "Demo discovery complete", message: `${demoBusinesses.length} fictional leads are ready to review.`, entityType: "Campaign", entityId: campaign.id } });
    return reply.status(201).send(ok(request, { runId: run.id, imported: existing === 0 ? demoBusinesses.length : 0, total: await prisma.lead.count({ where: { campaignId: campaign.id } }) }));
  });

  app.get("/", async (request, reply) => {
    const query = z.object({ page: z.coerce.number().int().positive().default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), search: z.string().optional(), campaignId: z.string().optional(), stage: z.string().optional() }).safeParse(request.query);
    if (!query.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the lead filters.", query.error.flatten());
    const where = { deletedAt: null, ...(query.data.campaignId ? { campaignId: query.data.campaignId } : {}), ...(query.data.stage ? { pipelineStage: query.data.stage } : {}), ...(query.data.search ? { businessName: { contains: query.data.search } } : {}) };
    const [items, total] = await prisma.$transaction([
      prisma.lead.findMany({ where, include: { campaign: { select: { name: true } }, scores: { orderBy: { createdAt: "desc" }, take: 1 } }, orderBy: [{ score: "desc" }, { discoveredAt: "desc" }], skip: (query.data.page - 1) * query.data.pageSize, take: query.data.pageSize }),
      prisma.lead.count({ where })
    ]);
    return ok(request, { items, pagination: { page: query.data.page, pageSize: query.data.pageSize, total, pages: Math.ceil(total / query.data.pageSize) } });
  });

  app.get("/:id", async (request, reply) => {
    const params = idParams.safeParse(request.params);
    if (!params.success) return fail(reply, request, 400, "VALIDATION_ERROR", "A lead ID is required.");
    const lead = await prisma.lead.findUnique({ where: { id: params.data.id }, include: { campaign: true, websiteChecks: { orderBy: { checkedAt: "desc" } }, scores: { orderBy: { createdAt: "desc" } }, audits: { orderBy: { createdAt: "desc" } }, outreachDrafts: { include: { approvals: true }, orderBy: { createdAt: "desc" } }, conversations: { include: { messages: { orderBy: { createdAt: "asc" } } }, orderBy: { updatedAt: "desc" } }, proposals: { include: { project: true }, orderBy: { createdAt: "desc" } }, stageHistory: { orderBy: { changedAt: "desc" } } } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    return ok(request, lead);
  });

  app.post("/:id/verify-website", async (request, reply) => {
    const params = idParams.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const evidence = lead.websiteUrl ? [`Source website URL: ${lead.websiteUrl}`, `Demo classifier status: ${lead.websiteStatus}`] : ["No website URL was supplied by the source", lead.instagramUrl ? "A social profile is available" : "No independent web presence was found"];
    const status = lead.websiteUrl ? lead.websiteStatus : lead.instagramUrl ? "SOCIAL_ONLY" : "NO_WEBSITE";
    const check = await prisma.$transaction(async (tx) => {
      const result = await tx.leadWebsiteCheck.create({ data: { leadId: lead.id, status, confidence: 0.94, evidence: JSON.stringify(evidence), finalUrl: lead.websiteUrl, domain: lead.websiteUrl ? new URL(lead.websiteUrl).hostname : null, responseTimeMs: lead.websiteUrl ? 120 : null } });
      await tx.lead.update({ where: { id: lead.id }, data: { websiteStatus: status } });
      return result;
    });
    return ok(request, check);
  });

  app.post("/:id/score", async (request, reply) => {
    const params = idParams.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const result = scoreLead(lead);
    const score = await prisma.$transaction(async (tx) => {
      const saved = await tx.leadScore.create({ data: { leadId: lead.id, rulesScore: result.score, combinedScore: result.score, confidence: 0.96, breakdown: JSON.stringify(result.breakdown), explanation: "Calculated from transparent LeadPilot scoring rules.", recommendedChannel: lead.whatsapp ? "WHATSAPP" : lead.email ? "EMAIL" : "PHONE", buyingSignals: JSON.stringify(result.breakdown.filter((item) => item.points > 0).map((item) => item.label)), riskIndicators: JSON.stringify(result.breakdown.filter((item) => item.points < 0).map((item) => item.label)) } });
      await tx.lead.update({ where: { id: lead.id }, data: { score: result.score, scoreConfidence: 0.96, pipelineStage: result.score >= 50 && lead.pipelineStage === "NEW" ? "QUALIFIED" : lead.pipelineStage } });
      return saved;
    });
    return ok(request, score);
  });

  app.post("/:id/audit", async (request, reply) => {
    const params = idParams.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const audit = await prisma.websiteAudit.create({ data: { leadId: lead.id, confidence: 0.91, provider: "DEMO", model: "deterministic-v1", promptVersion: "website-audit-v1", evidence: JSON.stringify([`Website status: ${lead.websiteStatus}`, `Business category: ${lead.category}`, `Review count: ${lead.reviewCount ?? "not available"}`]), content: JSON.stringify({ businessOverview: `${lead.businessName} is listed as a ${lead.category} in ${lead.city}.`, currentPresence: lead.websiteStatus, problems: lead.websiteStatus === "PROFESSIONAL_WEBSITE" ? [] : ["No verified professional website was found"], missedOpportunities: ["A dedicated site could provide service and contact information"], recommendedPages: ["Home", "Services", "About", "Contact"], recommendedFeatures: ["WhatsApp contact", "Map", "Enquiry form"], localSeo: ["Use consistent business name and location details"], suggestedPackage: lead.score >= 65 ? "Business Website" : "Starter Website", factLabel: "Detected facts are derived only from stored lead data; all opportunities are recommendations." }) } });
    await prisma.lead.update({ where: { id: lead.id }, data: { pipelineStage: "AUDIT_READY" } });
    return reply.status(201).send(ok(request, audit));
  });

  app.post("/:id/outreach", async (request, reply) => {
    const params = idParams.parse(request.params);
    const body = generateOutreachSchema.safeParse(request.body);
    if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Choose a valid channel and tone.", body.error.flatten());
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    if (["OPTED_OUT", "DO_NOT_CONTACT"].includes(lead.consentStatus)) return fail(reply, request, 409, "CONTACT_PROHIBITED", "This lead cannot receive outreach because of its consent status.");
    const observation = lead.websiteStatus === "NO_WEBSITE" ? "I couldn't find a dedicated website for your business" : `I noticed your current online presence is listed as ${lead.websiteStatus.toLowerCase().replaceAll("_", " ")}`;
    const plainText = `Hi ${lead.ownerName ?? lead.businessName} — ${observation}. I build clear, mobile-friendly websites for local ${lead.category.toLowerCase()} businesses. Would you be open to a short, no-pressure website idea for ${lead.businessName}?`;
    const draft = await prisma.outreachDraft.create({ data: { leadId: lead.id, channel: body.data.channel, tone: body.data.tone, subject: body.data.channel === "EMAIL" ? `Website idea for ${lead.businessName}` : null, plainText, html: body.data.channel === "EMAIL" ? `<p>${plainText}</p><p>If you would rather not hear from me, just let me know.</p>` : null, evidence: JSON.stringify([`Business name: ${lead.businessName}`, `Category: ${lead.category}`, `Website status: ${lead.websiteStatus}`]), confidence: 0.9, provider: "DEMO", model: "deterministic-v1" } });
    await prisma.lead.update({ where: { id: lead.id }, data: { pipelineStage: "CONTACT_APPROVAL" } });
    return reply.status(201).send(ok(request, draft));
  });

  app.post("/:id/approve", async (request, reply) => {
    const params = idParams.parse(request.params);
    const draft = await prisma.outreachDraft.findUnique({ where: { id: params.id }, include: { lead: true } });
    if (!draft) return fail(reply, request, 404, "DRAFT_NOT_FOUND", "The outreach draft could not be found.");
    if (["OPTED_OUT", "DO_NOT_CONTACT"].includes(draft.lead.consentStatus)) return fail(reply, request, 409, "CONTACT_PROHIBITED", "This lead cannot receive outreach because of its consent status.");
    const result = await prisma.$transaction(async (tx) => {
      const approval = await tx.outreachApproval.create({ data: { draftId: draft.id, decision: "APPROVED" } });
      await tx.outreachDraft.update({ where: { id: draft.id }, data: { status: "APPROVED" } });
      await tx.lead.update({ where: { id: draft.leadId }, data: { consentStatus: "USER_APPROVED_CONTACT" } });
      return approval;
    });
    return ok(request, result);
  });

  app.post("/:id/mark-sent", async (request, reply) => {
    const params = idParams.parse(request.params);
    const draft = await prisma.outreachDraft.findUnique({ where: { id: params.id }, include: { lead: true } });
    if (!draft) return fail(reply, request, 404, "DRAFT_NOT_FOUND", "The outreach draft could not be found.");
    if (draft.status !== "APPROVED") return fail(reply, request, 409, "APPROVAL_REQUIRED", "Approve the first-contact message before marking it sent.");
    await prisma.$transaction([prisma.outreachDraft.update({ where: { id: draft.id }, data: { status: "SENT", sentAt: new Date() } }), prisma.lead.update({ where: { id: draft.leadId }, data: { consentStatus: "CONTACTED", pipelineStage: "CONTACTED" } })]);
    return ok(request, { sent: true });
  });

  app.patch("/:id/stage", async (request, reply) => {
    const params = idParams.parse(request.params);
    const body = updateStageSchema.safeParse(request.body);
    if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Choose a valid pipeline stage.");
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const updated = await prisma.$transaction(async (tx) => {
      const value = await tx.lead.update({ where: { id: lead.id }, data: { pipelineStage: body.data.stage } });
      await tx.pipelineStageHistory.create({ data: { leadId: lead.id, fromStage: lead.pipelineStage, toStage: body.data.stage } });
      return value;
    });
    return ok(request, updated);
  });
}
