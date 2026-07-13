import { prisma } from "@leadpilot/database";
import { generateOutreachSchema, scoreLead, updateStageSchema } from "@leadpilot/shared";
import type { FastifyInstance } from "fastify";
import { chromium } from "playwright";
import * as XLSX from "xlsx";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";
import { verifyWebsite } from "../../services/website-verifier.js";
import { demoBusinesses } from "./demo-data.js";

const idParams = z.object({ id: z.string().min(1) });
const generatedOutreachSchema = z.object({ subject: z.string().trim().max(160).nullable().optional(), message: z.string().trim().min(20).max(2000) });
const manualLeadSchema = z.object({
  campaignId: z.string().min(1), businessName: z.string().trim().min(2), category: z.string().trim().min(2),
  city: z.string().trim().min(2), phone: z.string().trim().optional(), email: z.string().trim().email().optional(),
  websiteUrl: z.string().url().optional(), address: z.string().trim().optional(), source: z.string().trim().default("MANUAL")
});

const normalizeName = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const normalizePhone = (value: string | null | undefined): string => value?.replace(/\D/g, "") ?? "";
const whatsappUrl = (phone: string | null | undefined, message: string): string | null => { const digits = normalizePhone(phone); if (!digits) return null; const number = digits.length === 10 ? `91${digits}` : digits.length === 11 && digits.startsWith("0") ? `91${digits.slice(1)}` : digits; return `https://wa.me/${number}?text=${encodeURIComponent(message)}`; };

async function generateGeminiOutreach(lead: { businessName: string; ownerName: string | null; category: string; city: string; websiteStatus: string; rating: number | null; reviewCount: number | null }, profile: { businessName?: string; ownerName?: string; portfolioUrl?: string; businessDescription?: string }, channel: string, tone: string, previousMessages: string[]): Promise<{ subject: string | null; message: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY; const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash"; if (!apiKey) throw new Error("GEMINI_API_KEY is required for live outreach."); const startedAt = Date.now(); let lastError = "Gemini returned invalid outreach.";
  const prompt = `Write one personalised ${channel.toLowerCase()} first-contact message for a freelancer offering website services. Use a ${tone.toLowerCase()} tone and a different approach from every previous message. Build trust through honest identification, specific verified facts, a no-pressure offer, and the sender's exact portfolio URL when available. Do not invent facts, prices, guarantees, results, clients, testimonials, or existing relationships. Keep it concise, respectful, and end with a low-pressure question. Sender: ${profile.ownerName ?? "freelancer"}; sender business: ${profile.businessName ?? "unknown"}; sender description: ${profile.businessDescription ?? "website freelancer"}; portfolio: ${profile.portfolioUrl || "not configured"}. Lead business: ${lead.businessName}; owner: ${lead.ownerName ?? "unknown"}; category: ${lead.category}; city: ${lead.city}; website status: ${lead.websiteStatus}; rating: ${lead.rating ?? "unknown"}; reviews: ${lead.reviewCount ?? "unknown"}. Previous messages to avoid repeating: ${JSON.stringify(previousMessages)}. Return JSON with message and include subject only for email.`;
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey }, signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS ?? 60000)), body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: attempt ? 1 : 0.85, responseMimeType: "application/json", responseSchema: { type: "OBJECT", properties: { subject: { type: "STRING" }, message: { type: "STRING" } }, required: ["message"] } } }) });
      const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
      if (!response.ok) { lastError = payload.error?.message ?? `Gemini request failed with status ${response.status}.`; continue; }
      let decoded: unknown = {}; try { decoded = JSON.parse(payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}"); } catch { lastError = "Gemini returned malformed JSON."; continue; } const parsed = generatedOutreachSchema.safeParse(decoded);
      if (parsed.success) { const message = profile.portfolioUrl && !parsed.data.message.includes(profile.portfolioUrl) ? `${parsed.data.message}\n\nPortfolio: ${profile.portfolioUrl}` : parsed.data.message; await prisma.aiRequestLog.create({ data: { feature: "OUTREACH", provider: "GEMINI", model, promptVersion: "outreach-v3", status: "SUCCEEDED", latencyMs: Date.now() - startedAt, inputTokens: payload.usageMetadata?.promptTokenCount ?? null, outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null } }); return { subject: channel === "EMAIL" ? parsed.data.subject ?? `Website idea for ${lead.businessName}` : null, message, model }; }
    }
    throw new Error(lastError);
  } catch (error) { const message = error instanceof Error ? error.message : lastError; await prisma.aiRequestLog.create({ data: { feature: "OUTREACH", provider: "GEMINI", model, promptVersion: "outreach-v3", status: "FAILED", latencyMs: Date.now() - startedAt, error: message } }); throw error; }
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let value = ""; let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!;
    if (character === '"' && quoted && text[index + 1] === '"') { value += '"'; index += 1; }
    else if (character === '"') quoted = !quoted;
    else if (character === "," && !quoted) { row.push(value.trim()); value = ""; }
    else if ((character === "\n" || character === "\r") && !quoted) { if (character === "\r" && text[index + 1] === "\n") index += 1; row.push(value.trim()); if (row.some(Boolean)) rows.push(row); row = []; value = ""; }
    else value += character;
  }
  row.push(value.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}

export async function leadRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.post("/manual", async (request, reply) => {
    const parsed = manualLeadSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the lead details.", parsed.error.flatten());
    const campaign = await prisma.campaign.findUnique({ where: { id: parsed.data.campaignId } });
    if (!campaign) return fail(reply, request, 404, "CAMPAIGN_NOT_FOUND", "The campaign could not be found.");
    const lead = await prisma.lead.create({ data: { campaignId: parsed.data.campaignId, businessName: parsed.data.businessName, normalizedName: normalizeName(parsed.data.businessName), category: parsed.data.category, city: parsed.data.city, phone: parsed.data.phone ?? null, email: parsed.data.email ?? null, websiteUrl: parsed.data.websiteUrl ?? null, address: parsed.data.address ?? null, source: parsed.data.source, country: campaign.country, state: campaign.state, websiteStatus: parsed.data.websiteUrl ? "UNKNOWN" : "NO_WEBSITE", rawSourceData: JSON.stringify({ enteredManually: true }), sources: { create: { source: parsed.data.source, rawData: JSON.stringify(parsed.data) } } } });
    await prisma.activityLog.create({ data: { userId: request.userId, action: "LEAD_IMPORT", entity: "Lead", entityId: lead.id, metadata: JSON.stringify({ method: "manual" }) } });
    return reply.status(201).send(ok(request, lead));
  });

  app.post("/import/csv", async (request, reply) => {
    const parsed = z.object({ campaignId: z.string().min(1), csv: z.string().min(1).max(5_000_000), mapping: z.record(z.string(), z.string()).default({}) }).safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Provide CSV content and a campaign.", parsed.error.flatten());
    const campaign = await prisma.campaign.findUnique({ where: { id: parsed.data.campaignId } });
    if (!campaign) return fail(reply, request, 404, "CAMPAIGN_NOT_FOUND", "The campaign could not be found.");
    const rows = parseCsv(parsed.data.csv); const headers = rows.shift()?.map((header) => header.trim()) ?? [];
    const column = (field: string): number => headers.indexOf(parsed.data.mapping[field] ?? field);
    const errors: Array<{ row: number; message: string }> = []; const importedIds: string[] = []; let duplicates = 0;
    for (const [index, values] of rows.entries()) {
      const businessName = values[column("businessName")]?.trim() ?? ""; const category = values[column("category")]?.trim() ?? ""; const city = values[column("city")]?.trim() || campaign.city;
      if (businessName.length < 2 || category.length < 2) { errors.push({ row: index + 2, message: "Business name and category are required." }); continue; }
      const phone = values[column("phone")]?.trim() || null; const email = values[column("email")]?.trim() || null; const websiteUrl = values[column("websiteUrl")]?.trim() || null;
      const match = await prisma.lead.findFirst({ where: { campaignId: campaign.id, deletedAt: null, OR: [{ normalizedName: normalizeName(businessName), city }, ...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])] } });
      if (match) { duplicates += 1; continue; }
      try {
        const rawData = Object.fromEntries(headers.map((header, position) => [header, values[position] ?? ""]));
        const lead = await prisma.lead.create({ data: { campaignId: campaign.id, businessName, normalizedName: normalizeName(businessName), category, city, state: campaign.state, country: campaign.country, phone, email, websiteUrl, websiteStatus: websiteUrl ? "UNKNOWN" : "NO_WEBSITE", source: "CSV", rawSourceData: JSON.stringify(rawData), sources: { create: { source: "CSV", rawData: JSON.stringify(rawData) } } } }); importedIds.push(lead.id);
      } catch { errors.push({ row: index + 2, message: "The row could not be imported." }); }
    }
    await prisma.activityLog.create({ data: { userId: request.userId, action: "LEAD_IMPORT", entity: "Campaign", entityId: campaign.id, metadata: JSON.stringify({ method: "csv", imported: importedIds.length, duplicates, errors: errors.length }) } });
    return ok(request, { preview: rows.slice(0, 5), totalRows: rows.length, imported: importedIds.length, duplicates, errors, importedIds });
  });

  app.post("/duplicates/scan", async (request) => {
    const leads = await prisma.lead.findMany({ where: { deletedAt: null }, orderBy: { discoveredAt: "asc" } }); const groups: string[][] = []; const assigned = new Set<string>();
    for (const lead of leads) {
      if (assigned.has(lead.id)) continue;
      const matches = leads.filter((candidate) => candidate.id !== lead.id && !assigned.has(candidate.id) && (candidate.normalizedName === lead.normalizedName && candidate.city === lead.city || Boolean(normalizePhone(lead.phone) && normalizePhone(candidate.phone) === normalizePhone(lead.phone)) || Boolean(lead.email && candidate.email?.toLowerCase() === lead.email.toLowerCase())));
      if (matches.length) { const ids = [lead.id, ...matches.map((match) => match.id)]; ids.forEach((id) => assigned.add(id)); groups.push(ids); }
    }
    await prisma.duplicateGroup.deleteMany({ where: { status: "PENDING" } });
    const created = await prisma.$transaction(groups.map((leadIds) => prisma.duplicateGroup.create({ data: { leadIds: JSON.stringify(leadIds), suggestedWinner: leadIds[0] ?? null, confidence: 0.9 } })));
    return ok(request, created);
  });

  app.get("/duplicates", async (request) => ok(request, await prisma.duplicateGroup.findMany({ orderBy: { createdAt: "desc" } })));

  app.post("/duplicates/:id/merge", async (request, reply) => {
    const { id } = idParams.parse(request.params); const body = z.object({ winnerId: z.string().min(1) }).parse(request.body); const group = await prisma.duplicateGroup.findUnique({ where: { id } });
    if (!group) return fail(reply, request, 404, "DUPLICATE_GROUP_NOT_FOUND", "The duplicate group could not be found.");
    const ids = JSON.parse(group.leadIds) as string[]; if (!ids.includes(body.winnerId)) return fail(reply, request, 400, "INVALID_MERGE_WINNER", "Choose a lead from this duplicate group.");
    const winner = await prisma.lead.findUnique({ where: { id: body.winnerId } }); const loserId = ids.find((leadId) => leadId !== body.winnerId); const loser = loserId ? await prisma.lead.findUnique({ where: { id: loserId } }) : null;
    if (!winner || !loser) return fail(reply, request, 404, "LEAD_NOT_FOUND", "A duplicate lead could not be found.");
    const merge = await prisma.$transaction(async (tx) => { const record = await tx.leadMerge.create({ data: { winnerLeadId: winner.id, loserLeadId: loser.id, beforeState: JSON.stringify({ phone: winner.phone, email: winner.email, websiteUrl: winner.websiteUrl }) } }); await tx.lead.update({ where: { id: winner.id }, data: { phone: winner.phone ?? loser.phone, email: winner.email ?? loser.email, websiteUrl: winner.websiteUrl ?? loser.websiteUrl } }); await tx.lead.update({ where: { id: loser.id }, data: { deletedAt: new Date() } }); await tx.duplicateGroup.update({ where: { id: group.id }, data: { status: "MERGED", suggestedWinner: winner.id } }); return record; });
    return ok(request, merge);
  });

  app.post("/merges/:id/reverse", async (request, reply) => {
    const { id } = idParams.parse(request.params); const merge = await prisma.leadMerge.findUnique({ where: { id } });
    if (!merge || merge.status !== "MERGED") return fail(reply, request, 404, "MERGE_NOT_FOUND", "An active merge could not be found.");
    const before = JSON.parse(merge.beforeState) as { phone: string | null; email: string | null; websiteUrl: string | null };
    await prisma.$transaction([prisma.lead.update({ where: { id: merge.winnerLeadId }, data: before }), prisma.lead.update({ where: { id: merge.loserLeadId }, data: { deletedAt: null } }), prisma.leadMerge.update({ where: { id }, data: { status: "REVERSED", reversedAt: new Date() } })]);
    return ok(request, { reversed: true });
  });

  app.get("/export", async (request, reply) => {
    const query = z.object({ format: z.enum(["csv", "xlsx", "pdf", "json"]).default("json"), scope: z.enum(["all", "required"]).default("all"), campaignId: z.string().optional(), campaignRunId: z.string().optional() }).parse(request.query); const leads = await prisma.lead.findMany({ where: { deletedAt: null, ...(env.DEMO_MODE ? {} : { isDemo: false, websiteUrl: null }), ...(query.scope === "required" ? { websiteUrl: null, OR: [{ instagramUrl: { not: null } }, { facebookUrl: { not: null } }, { linkedinUrl: { not: null } }] } : {}), ...(query.campaignId ? { campaignId: query.campaignId } : {}), ...(query.campaignRunId ? { sourceSnapshots: { some: { campaignRunId: query.campaignRunId } } } : {}) }, orderBy: [{ score: "desc" }, { scoreConfidence: "desc" }, { rating: "desc" }, { reviewCount: "desc" }, { discoveredAt: "desc" }] });
    await prisma.activityLog.create({ data: { userId: request.userId, action: "DATA_EXPORT", entity: "Lead", metadata: JSON.stringify({ format: query.format, count: leads.length }) } });
    if (query.format === "json") return reply.type("application/json").send(leads);
    const rows = leads.map((lead) => ({ businessName: lead.businessName, category: lead.category, city: lead.city, state: lead.state, location: [lead.city, lead.state].filter(Boolean).join(", "), phone: lead.phone, email: lead.email, instagram: lead.instagramUrl, facebook: lead.facebookUrl, linkedin: lead.linkedinUrl, rating: lead.rating, reviewCount: lead.reviewCount, websiteStatus: "NO_WEBSITE", score: `${lead.score}/100`, pipelineStage: lead.pipelineStage })); const fileName = query.campaignRunId ? `leadpilot-run-${query.campaignRunId}` : "leadpilot-leads";
    if (query.format === "xlsx") { const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "Leads"); const file = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer; return reply.type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").header("content-disposition", `attachment; filename="${fileName}.xlsx"`).send(file); }
    if (query.format === "pdf") { const escapeHtml = (value: unknown): string => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); const browser = await chromium.launch({ headless: true }); try { const page = await browser.newPage(); await page.setContent(`<html><head><style>body{font:12px Arial;color:#18202b;padding:32px}h1{color:#2563eb}table{width:100%;border-collapse:collapse}th,td{padding:7px;border:1px solid #ddd;text-align:left}th{background:#f1f5f9}</style></head><body><h1>LeadPilot Leads</h1><p>${rows.length} businesses without websites, ordered by score.</p><table><thead><tr><th>Business</th><th>Category</th><th>Location</th><th>Contact</th><th>Rating</th><th>Reviews</th><th>Score</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${escapeHtml(row.businessName)}</td><td>${escapeHtml(row.category)}</td><td>${escapeHtml(row.location)}</td><td>${escapeHtml(row.phone ?? row.email ?? row.instagram ?? row.facebook ?? row.linkedin)}</td><td>${escapeHtml(row.rating)}</td><td>${escapeHtml(row.reviewCount)}</td><td>${escapeHtml(row.score)}</td></tr>`).join("")}</tbody></table></body></html>`); const pdf = await page.pdf({ format: "A4", landscape: true, printBackground: true }); return reply.type("application/pdf").header("content-disposition", `attachment; filename="${fileName}.pdf"`).send(pdf); } finally { await browser.close(); } }
    const headers = Object.keys(rows[0] ?? { businessName: "", category: "", city: "", state: "", location: "", phone: "", email: "", instagram: "", facebook: "", linkedin: "", rating: "", reviewCount: "", websiteStatus: "", score: "", pipelineStage: "" }); const escape = (value: unknown): string => `"${String(value ?? "").replaceAll('"', '""')}"`;
    return reply.type("text/csv").header("content-disposition", `attachment; filename="${fileName}.csv"`).send([headers.join(","), ...rows.map((row) => headers.map((header) => escape(row[header as keyof typeof row])).join(","))].join("\n"));
  });

  app.post("/campaigns/:id/demo-discovery", async (request, reply) => {
    if (!env.DEMO_MODE) return fail(reply, request, 404, "DEMO_MODE_DISABLED", "Demo discovery is unavailable in live mode.");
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
    const query = z.object({ page: z.coerce.number().int().positive().default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), scope: z.enum(["all", "required"]).default("all"), search: z.string().optional(), campaignId: z.string().optional(), campaignRunId: z.string().optional(), stage: z.string().optional() }).safeParse(request.query);
    if (!query.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the lead filters.", query.error.flatten());
    const where = { deletedAt: null, ...(env.DEMO_MODE ? {} : { isDemo: false, websiteUrl: null }), ...(query.data.scope === "required" ? { websiteUrl: null, OR: [{ instagramUrl: { not: null } }, { facebookUrl: { not: null } }, { linkedinUrl: { not: null } }] } : {}), ...(query.data.campaignId ? { campaignId: query.data.campaignId } : {}), ...(query.data.campaignRunId ? { sourceSnapshots: { some: { campaignRunId: query.data.campaignRunId } } } : {}), ...(query.data.stage ? { pipelineStage: query.data.stage } : {}), ...(query.data.search ? { businessName: { contains: query.data.search } } : {}) };
    const [items, total] = await prisma.$transaction([
      prisma.lead.findMany({ where, include: { campaign: { select: { name: true } }, scores: { orderBy: { createdAt: "desc" }, take: 1 } }, orderBy: [{ score: "desc" }, { scoreConfidence: "desc" }, { rating: "desc" }, { reviewCount: "desc" }, { discoveredAt: "desc" }], skip: (query.data.page - 1) * query.data.pageSize, take: query.data.pageSize }),
      prisma.lead.count({ where })
    ]);
    return ok(request, { items, pagination: { page: query.data.page, pageSize: query.data.pageSize, total, pages: Math.ceil(total / query.data.pageSize) } });
  });

  app.get("/:id", async (request, reply) => {
    const params = idParams.safeParse(request.params);
    if (!params.success) return fail(reply, request, 400, "VALIDATION_ERROR", "A lead ID is required.");
    const lead = await prisma.lead.findUnique({ where: { id: params.data.id }, include: { campaign: true, websiteChecks: { orderBy: { checkedAt: "desc" } }, scores: { orderBy: { createdAt: "desc" } }, audits: { orderBy: { createdAt: "desc" } }, outreachDrafts: { include: { approvals: true }, orderBy: { createdAt: "desc" } }, conversations: { include: { messages: { orderBy: { createdAt: "asc" } } }, orderBy: { updatedAt: "desc" } }, proposals: { include: { project: true }, orderBy: { createdAt: "desc" } }, stageHistory: { orderBy: { changedAt: "desc" } } } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    return ok(request, { ...lead, outreachDrafts: lead.outreachDrafts.map((draft) => ({ ...draft, waUrl: draft.channel === "WHATSAPP" ? whatsappUrl(lead.whatsapp ?? lead.phone, draft.plainText) : null })) });
  });

  app.post("/:id/verify-website", async (request, reply) => {
    const params = idParams.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const liveResult = lead.websiteUrl && !lead.isDemo ? await verifyWebsite(lead.websiteUrl, lead.businessName) : null;
    const evidence = liveResult?.evidence ?? (lead.websiteUrl ? [`Source website URL: ${lead.websiteUrl}`, `Demo classifier status: ${lead.websiteStatus}`] : ["No website URL was supplied by the source", lead.instagramUrl ? "A social profile is available" : "No independent web presence was found"]);
    const status = liveResult?.status ?? (lead.websiteUrl ? lead.websiteStatus : lead.instagramUrl ? "SOCIAL_ONLY" : "NO_WEBSITE");
    const check = await prisma.$transaction(async (tx) => {
      const result = await tx.leadWebsiteCheck.create({ data: { leadId: lead.id, status, confidence: liveResult?.confidence ?? 0.94, evidence: JSON.stringify(evidence), httpStatus: liveResult?.httpStatus ?? null, finalUrl: liveResult?.finalUrl ?? lead.websiteUrl, domain: liveResult?.domain ?? (lead.websiteUrl ? new URL(lead.websiteUrl).hostname : null), responseTimeMs: liveResult?.responseTimeMs ?? (lead.websiteUrl ? 120 : null), errorDetails: liveResult?.errorDetails ?? null } });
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
      const saved = await tx.leadScore.create({ data: { leadId: lead.id, rulesScore: result.score, combinedScore: result.score, confidence: 0.96, breakdown: JSON.stringify(result.breakdown), explanation: "Calculated from transparent LeadPilot scoring rules.", recommendedChannel: lead.whatsapp ? "WHATSAPP" : lead.instagramUrl ? "INSTAGRAM" : lead.email ? "EMAIL" : lead.phone ? "PHONE" : "MANUAL", buyingSignals: JSON.stringify(result.breakdown.filter((item) => item.points > 0).map((item) => item.label)), riskIndicators: JSON.stringify(result.breakdown.filter((item) => item.points < 0).map((item) => item.label)) } });
      await tx.lead.update({ where: { id: lead.id }, data: { score: result.score, scoreConfidence: 0.96, pipelineStage: result.score >= 50 && lead.pipelineStage === "NEW" ? "QUALIFIED" : lead.pipelineStage } });
      return saved;
    });
    return ok(request, score);
  });

  app.post("/:id/audit", async (request, reply) => {
    const params = idParams.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id: params.id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    if (!env.DEMO_MODE && !process.env.AI_PROVIDER) return fail(reply, request, 503, "AI_PROVIDER_UNAVAILABLE", "Configure an AI provider before generating a live audit.");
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
    if (!env.DEMO_MODE && process.env.AI_PROVIDER !== "gemini") return fail(reply, request, 503, "AI_PROVIDER_UNAVAILABLE", "Configure Gemini before generating live outreach.");
    if (["OPTED_OUT", "DO_NOT_CONTACT"].includes(lead.consentStatus)) return fail(reply, request, 409, "CONTACT_PROHIBITED", "This lead cannot receive outreach because of its consent status.");
    const [previousDrafts, versionCount, profileSetting] = await prisma.$transaction([prisma.outreachDraft.findMany({ where: { leadId: lead.id, channel: body.data.channel }, select: { plainText: true }, orderBy: { createdAt: "desc" }, take: 8 }), prisma.outreachDraft.count({ where: { leadId: lead.id, channel: body.data.channel } }), prisma.appSetting.findUnique({ where: { key: "onboarding" } })]); const version = versionCount + 1; const profile = profileSetting ? JSON.parse(profileSetting.value) as { businessName?: string; ownerName?: string; portfolioUrl?: string; businessDescription?: string } : {}; const trustLine = `${profile.ownerName ? ` I'm ${profile.ownerName}${profile.businessName ? ` from ${profile.businessName}` : ""}.` : ""}${profile.portfolioUrl ? ` You can review my work here: ${profile.portfolioUrl}.` : ""} No pressure—I'm happy to share one practical idea first.`;
    let subject: string | null = null; let plainText: string; let provider: string; let model: string;
    if (env.DEMO_MODE) { const name = lead.ownerName ?? lead.businessName; const approaches = [`Hi ${name} — I noticed ${lead.businessName} does not appear to have a dedicated website. Would a quick homepage idea be useful?`, `Hi ${name}, your ${lead.category.toLowerCase()} business caught my attention. I help local businesses make services and contact details easier to find online. Open to a brief idea?`, `Hi ${name} — quick question: are you currently relying on listings and social profiles for enquiries? I could share a simple website approach for ${lead.businessName}.`, `Hi ${name}, I build focused mobile-friendly websites for local businesses in ${lead.city}. May I send one practical suggestion for ${lead.businessName}?`]; plainText = `${approaches[(version - 1) % approaches.length]!}${trustLine}`; subject = body.data.channel === "EMAIL" ? `A website idea for ${lead.businessName}` : null; provider = "DEMO"; model = "outreach-variants-v2"; }
    else { try { const generated = await generateGeminiOutreach(lead, profile, body.data.channel, body.data.tone, previousDrafts.map((draft) => draft.plainText)); subject = generated.subject; plainText = generated.message; provider = "GEMINI"; model = generated.model; } catch (error) { const message = error instanceof Error ? error.message : "Gemini could not generate outreach."; return fail(reply, request, 503, "AI_GENERATION_FAILED", /abort|timeout/i.test(message) ? `Gemini did not respond within ${Math.round(Number(process.env.AI_TIMEOUT_MS ?? 60000) / 1000)} seconds. Try generating the outreach again.` : message); } }
    const draft = await prisma.outreachDraft.create({ data: { leadId: lead.id, channel: body.data.channel, tone: body.data.tone, subject, plainText, html: body.data.channel === "EMAIL" ? `<p>${plainText}</p><p>If you would rather not hear from me, just let me know.</p>` : null, evidence: JSON.stringify([`Business name: ${lead.businessName}`, `Category: ${lead.category}`, `City: ${lead.city}`, `Website status: ${lead.websiteStatus}`, `Variation: ${version}`]), confidence: env.DEMO_MODE ? 0.8 : 0.9, provider, model, version } });
    await prisma.lead.update({ where: { id: lead.id }, data: { pipelineStage: "CONTACT_APPROVAL" } });
    return reply.status(201).send(ok(request, draft));
  });

  app.delete("/:id/outreach", async (request, reply) => {
    const params = idParams.parse(request.params);
    const draft = await prisma.outreachDraft.findUnique({ where: { id: params.id } });
    if (!draft) return fail(reply, request, 404, "DRAFT_NOT_FOUND", "The outreach draft could not be found.");
    await prisma.outreachDraft.delete({ where: { id: draft.id } });
    return ok(request, { deleted: true });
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
    return ok(request, { approval: result, waUrl: draft.channel === "WHATSAPP" ? whatsappUrl(draft.lead.whatsapp ?? draft.lead.phone, draft.plainText) : null });
  });

  app.post("/:id/mark-sent", async (request, reply) => {
    const params = idParams.parse(request.params);
    const draft = await prisma.outreachDraft.findUnique({ where: { id: params.id }, include: { lead: true } });
    if (!draft) return fail(reply, request, 404, "DRAFT_NOT_FOUND", "The outreach draft could not be found.");
    if (draft.status !== "APPROVED") return fail(reply, request, 409, "APPROVAL_REQUIRED", "Approve the first-contact message before marking it sent.");
    const conversation = await prisma.$transaction(async (tx) => {
      const existing = await tx.conversation.findFirst({ where: { leadId: draft.leadId, channel: draft.channel, status: "OPEN" }, orderBy: { updatedAt: "desc" } });
      const thread = existing ?? await tx.conversation.create({ data: { leadId: draft.leadId, channel: draft.channel } });
      const sentAt = new Date();
      await tx.message.create({ data: { conversationId: thread.id, direction: "OUTBOUND", body: draft.plainText, status: "SENT", sentAt, metadata: JSON.stringify({ outreachDraftId: draft.id }) } });
      await tx.conversation.update({ where: { id: thread.id }, data: { updatedAt: sentAt } });
      await tx.outreachDraft.update({ where: { id: draft.id }, data: { status: "SENT", sentAt } });
      await tx.lead.update({ where: { id: draft.leadId }, data: { consentStatus: "CONTACTED", pipelineStage: "CONTACTED" } });
      await tx.task.create({ data: { leadId: draft.leadId, title: `Follow up with ${draft.lead.businessName}`, description: `Review the ${draft.channel.toLowerCase()} outreach response and follow up if appropriate.`, priority: "MEDIUM", dueAt: new Date(Date.now() + 3 * 86400000) } });
      return thread;
    });
    return ok(request, { sent: true, conversationId: conversation.id });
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
