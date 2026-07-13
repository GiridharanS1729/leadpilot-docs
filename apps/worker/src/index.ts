import "dotenv/config";
import { randomUUID } from "node:crypto";
import { claimNextJob, completeJob, failJob, heartbeatJob, prisma, type Prisma } from "@leadpilot/database";
import { ApifyAdapter, decryptCredential, mapApifyRecord, verifyLiveWebsite } from "@leadpilot/integrations";
import { scoreLead } from "@leadpilot/shared";

const workerId = `worker-${randomUUID()}`;
const stoppedApifyStatuses = ["SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT"];
let running = true;

const normalizeName = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const text = (value: unknown): string | null => value === undefined || value === null || String(value).trim() === "" ? null : String(value).trim();
const firstText = (value: unknown): string | null => Array.isArray(value) ? text(value[0]) : text(value);
const number = (value: unknown): number | null => value === undefined || value === null || Number.isNaN(Number(value)) ? null : Number(value);
const webResultUrl = (value: unknown, domain: string): string | null => Array.isArray(value) ? value.map((item) => item && typeof item === "object" ? text((item as Record<string, unknown>).url) : null).find((url) => url?.includes(domain)) ?? null : null;

async function stage(runId: string, status: string, progressPercent: number, currentMessage: string, data: Prisma.CampaignRunUpdateInput = {}): Promise<void> {
  const run = await prisma.campaignRun.findUnique({ where: { id: runId }, select: { status: true } });
  if (!run || run.status === "CANCELLED") throw new Error("Campaign run cancelled.");
  await prisma.$transaction([
    prisma.campaignRun.update({ where: { id: runId }, data: { status, progressPercent, currentMessage, ...data } }),
    prisma.campaignRunLog.create({ data: { campaignRunId: runId, stage: status, message: currentMessage } })
  ]);
}

async function importRecords(runId: string, items: Record<string, unknown>[], mapping: Record<string, string>, requireContactableNoWebsite: boolean): Promise<string[]> {
  const run = await prisma.campaignRun.findUniqueOrThrow({ where: { id: runId }, include: { campaign: true } }); const requestedLeads = run.campaign.manualLeadQuantity ?? run.campaign.calculatedLeadQuantity; const leadIds: string[] = []; let stored = 0; let duplicates = 0; let unmatched = 0; let rejected = 0; let failed = 0;
  await stage(runId, "IMPORTING", 42, `Importing ${items.length} freshly fetched records.`, { rawRecordsCount: items.length });
  for (const [index, raw] of items.entries()) {
    const fetchedAt = new Date(); await prisma.rawLead.create({ data: { campaignRunId: runId, source: "APIFY", sourceRecordId: text(raw.placeId ?? raw.id), rawData: JSON.stringify(raw), fetchedAt } });
    const value = Object.keys(mapping).length ? mapApifyRecord(raw, mapping) : raw; const businessName = text(value.businessName ?? value.title ?? value.name); const category = text(value.category ?? value.categoryName ?? value.type);
    if (!businessName || !category) { failed += 1; await prisma.campaignRunLog.create({ data: { campaignRunId: runId, level: "ERROR", stage: "IMPORTING", message: `Record ${index + 1} is missing a business name or category.` } }); continue; }
    const city = text(value.city) ?? run.campaign.city; const sourceRecordId = text(value.sourceRecordId ?? value.placeId ?? value.id); const phone = firstText(value.phone ?? value.phoneNumber ?? value.phones); const email = firstText(value.email ?? value.emails); const websiteUrl = firstText(value.websiteUrl ?? value.website); const instagramUrl = firstText(value.instagramUrl ?? value.instagram ?? value.instagrams) ?? webResultUrl(value.webResults, "instagram.com"); const facebookUrl = firstText(value.facebookUrl ?? value.facebook ?? value.facebooks) ?? webResultUrl(value.webResults, "facebook.com"); const linkedinUrl = firstText(value.linkedinUrl ?? value.linkedin ?? value.linkedIns) ?? webResultUrl(value.webResults, "linkedin.com"); const matchesRule = !websiteUrl && Boolean(instagramUrl || facebookUrl || linkedinUrl);
    if (requireContactableNoWebsite && websiteUrl) { rejected += 1; continue; }
    const existing = await prisma.lead.findFirst({ where: { deletedAt: null, OR: [...(sourceRecordId ? [{ source: "APIFY", sourceRecordId }] : []), { normalizedName: normalizeName(businessName), city }, ...(phone ? [{ phone }] : []), ...(email ? [{ email }] : []), ...(websiteUrl ? [{ websiteUrl }] : [])] } });
    if (existing) { duplicates += 1; stored += 1; const qualifies = matchesRule || Boolean(existing.instagramUrl || existing.facebookUrl || existing.linkedinUrl); if (qualifies || !requireContactableNoWebsite) leadIds.push(existing.id); else unmatched += 1; await prisma.leadSourceSnapshot.create({ data: { leadId: existing.id, campaignRunId: runId, source: "APIFY", sourceRecordId, rawData: JSON.stringify(raw), fetchedAt } }); await prisma.lead.update({ where: { id: existing.id }, data: { instagramUrl: existing.instagramUrl ?? instagramUrl, facebookUrl: existing.facebookUrl ?? facebookUrl, linkedinUrl: existing.linkedinUrl ?? linkedinUrl, sourceFetchedAt: fetchedAt, lastRefreshedAt: fetchedAt } }); if (requireContactableNoWebsite && leadIds.length >= requestedLeads) break; continue; }
    const lead = await prisma.lead.create({ data: { campaignId: run.campaignId, businessName, normalizedName: normalizeName(businessName), category, description: text(value.description), phone, whatsapp: firstText(value.whatsapp), email, instagramUrl, facebookUrl, linkedinUrl, listingUrl: text(value.listingUrl ?? value.url), address: text(value.address), locality: text(value.locality), city, state: text(value.state) ?? run.campaign.state, postalCode: text(value.postalCode), country: text(value.country) ?? run.campaign.country, latitude: number(value.latitude), longitude: number(value.longitude), rating: number(value.rating ?? value.totalScore), reviewCount: number(value.reviewCount ?? value.reviewsCount), openingHours: value.openingHours ? JSON.stringify(value.openingHours) : null, websiteUrl, businessStatus: text(value.businessStatus) ?? "ACTIVE", locationCount: number(value.locationCount) ?? 1, ownerName: text(value.ownerName), source: "APIFY", sourceUrl: text(value.sourceUrl ?? value.url), sourceRecordId, rawSourceData: JSON.stringify(raw), discoveredAt: fetchedAt, sourceFetchedAt: fetchedAt, lastRefreshedAt: fetchedAt, sources: { create: { source: "APIFY", recordId: sourceRecordId, rawData: JSON.stringify(raw) } } } });
    await prisma.leadSourceSnapshot.create({ data: { leadId: lead.id, campaignRunId: runId, source: "APIFY", sourceRecordId, rawData: JSON.stringify(raw), fetchedAt } }); stored += 1; if (matchesRule || !requireContactableNoWebsite) leadIds.push(lead.id); else unmatched += 1; if (requireContactableNoWebsite && leadIds.length >= requestedLeads) break;
  }
  const qualifiedLeadIds = requireContactableNoWebsite ? [...new Set(leadIds)].slice(0, requestedLeads) : [...new Set(leadIds)]; await stage(runId, "DEDUPLICATING", 55, `Stored ${stored} businesses without websites; ${qualifiedLeadIds.length} matched My Rule, ${unmatched} did not match, and ${rejected} website listings were rejected.`, { validRecordsCount: qualifiedLeadIds.length, duplicateCount: duplicates, rejectedCount: unmatched + rejected, failedRecordCount: failed, recordsProcessed: items.length }); return qualifiedLeadIds;
}

async function enrichLeads(runId: string, leadIds: string[], demo: boolean): Promise<void> {
  let checked = 0; let qualified = 0; let rejected = 0; let failures = 0;
  await stage(runId, "VERIFYING_WEBSITES", 62, `Verifying ${leadIds.length} business websites live.`);
  for (const leadId of leadIds) {
    const lead = await prisma.lead.findUniqueOrThrow({ where: { id: leadId } }); const now = new Date();
    const result = lead.websiteUrl && !demo ? await verifyLiveWebsite(lead.websiteUrl, lead.businessName) : { status: lead.websiteUrl ? "UNKNOWN" : lead.instagramUrl || lead.facebookUrl || lead.linkedinUrl ? "SOCIAL_ONLY" : "NO_WEBSITE", confidence: .9, evidence: [demo ? "Clearly labelled demo verification." : "No website URL was returned by the live source."], httpStatus: null, finalUrl: lead.websiteUrl, domain: null, responseTimeMs: 0, errorDetails: null };
    await prisma.$transaction([prisma.leadWebsiteCheck.create({ data: { leadId, status: result.status, confidence: result.confidence, evidence: JSON.stringify(result.evidence), httpStatus: result.httpStatus, finalUrl: result.finalUrl, domain: result.domain, responseTimeMs: result.responseTimeMs, errorDetails: result.errorDetails } }), prisma.lead.update({ where: { id: leadId }, data: { websiteStatus: result.status, websiteVerifiedAt: now } })]); checked += 1;
  }
  await stage(runId, "SCORING", 78, `Scoring ${leadIds.length} businesses using the latest verification.`, { websitesChecked: checked });
  for (const leadId of leadIds) { const lead = await prisma.lead.findUniqueOrThrow({ where: { id: leadId } }); const result = scoreLead(lead); const isQualified = result.score >= (await prisma.campaign.findUniqueOrThrow({ where: { id: lead.campaignId } })).minimumLeadScore; await prisma.$transaction([prisma.leadScore.create({ data: { leadId, rulesScore: result.score, combinedScore: result.score, confidence: .96, breakdown: JSON.stringify(result.breakdown), explanation: "Calculated from the latest source and website verification data.", recommendedChannel: lead.whatsapp ? "WHATSAPP" : lead.instagramUrl ? "INSTAGRAM" : lead.email ? "EMAIL" : lead.phone ? "PHONE" : "MANUAL", buyingSignals: JSON.stringify(result.breakdown.filter(({ points }) => points > 0)), riskIndicators: JSON.stringify(result.breakdown.filter(({ points }) => points < 0)) } }), prisma.lead.update({ where: { id: leadId }, data: { score: result.score, scoreConfidence: .96, scoredAt: new Date(), pipelineStage: isQualified && lead.pipelineStage === "NEW" ? "QUALIFIED" : lead.pipelineStage } })]); if (isQualified) qualified += 1; else rejected += 1; }
  await stage(runId, "GENERATING_AUDITS", 90, demo ? "Generating clearly labelled demo audits." : "Preparing current-data audits.", { qualifiedCount: qualified, rejectedCount: { increment: rejected } });
  if (demo) for (const leadId of leadIds) { const lead = await prisma.lead.findUniqueOrThrow({ where: { id: leadId } }); await prisma.websiteAudit.create({ data: { leadId, content: JSON.stringify({ businessOverview: `${lead.businessName} is a fictional demo business.`, currentPresence: lead.websiteStatus, recommendations: ["Review the current online presence before outreach."] }), evidence: JSON.stringify(["Clearly labelled generated demo data"]), confidence: .8, provider: "DEMO", model: "deterministic-v1", promptVersion: "website-audit-v1" } }); await prisma.lead.update({ where: { id: leadId }, data: { auditGeneratedAt: new Date() } }); }
  else if (!process.env.AI_PROVIDER) { failures += qualified; await prisma.campaignRunLog.create({ data: { campaignRunId: runId, level: "ERROR", stage: "GENERATING_AUDITS", message: "AI provider is not configured; no fake audits were generated." } }); }
  await stage(runId, failures ? "PARTIALLY_COMPLETED" : "COMPLETED", 100, failures ? "Fresh leads were processed, but some audits failed." : "Campaign run completed with fresh data.", { failedRecordCount: { increment: failures }, completedAt: new Date() });
}

async function liveCampaignRun(runId: string): Promise<void> {
  const credential = await prisma.integrationCredential.findUnique({ where: { provider: "APIFY" } }); const token = credential?.enabled ? decryptCredential(credential.encryptedValue, process.env.CREDENTIAL_ENCRYPTION_KEY!) : process.env.APIFY_API_TOKEN; if (!token) throw new Error("APIFY_API_TOKEN is required for live campaign runs."); const run = await prisma.campaignRun.findUniqueOrThrow({ where: { id: runId } }); const payload = JSON.parse(run.inputPayload) as { actorInput: Record<string, unknown>; datasetMappings: Record<string, string> }; const apify = new ApifyAdapter(token);
  await stage(runId, "STARTING", 5, "Starting a new Apify Actor run.", { startedAt: new Date() }); const external = await apify.startActor(run.actorId, payload.actorInput); await stage(runId, "SCRAPING", 12, `Apify run ${external.id} is scraping current businesses.`, { apifyRunId: external.id });
  const deadline = Date.now() + Number(process.env.APIFY_RUN_TIMEOUT_MS ?? 900000); let current = external;
  while (!stoppedApifyStatuses.includes(current.status)) { if (Date.now() >= deadline) { await apify.cancelRun(external.id); throw new Error("The Apify run timed out."); } await new Promise((resolve) => setTimeout(resolve, Number(process.env.APIFY_POLL_INTERVAL_MS ?? 5000))); const local = await prisma.campaignRun.findUniqueOrThrow({ where: { id: runId } }); if (local.status === "CANCELLED") { await apify.cancelRun(external.id); throw new Error("Campaign run cancelled."); } current = await apify.getRun(external.id); }
  if (current.status !== "SUCCEEDED" || !current.datasetId) throw new Error(`Apify run stopped with status ${current.status}.`); await stage(runId, "FETCHING_DATASET", 32, `Fetching newly generated dataset ${current.datasetId}.`, { datasetId: current.datasetId, apifyUsage: current.usageTotalUsd === null ? null : JSON.stringify({ totalUsd: current.usageTotalUsd }) }); const items = await apify.getDatasetItems(current.datasetId); await prisma.campaignRun.update({ where: { id: runId }, data: { datasetFetchedAt: new Date() } }); const leadIds = await importRecords(runId, items, payload.datasetMappings, true); await enrichLeads(runId, leadIds, false);
}

async function demoCampaignRun(runId: string): Promise<void> {
  const run = await prisma.campaignRun.findUniqueOrThrow({ where: { id: runId }, include: { campaign: { include: { categories: true } } } }); await stage(runId, "STARTING", 10, "Starting clearly labelled demo discovery.", { startedAt: new Date() });
  const items = Array.from({ length: 20 }, (_, index) => ({ id: `${runId}-${index + 1}`, businessName: `Demo ${run.campaign.categories[index % run.campaign.categories.length]?.name ?? "Business"} ${index + 1}`, category: run.campaign.categories[index % run.campaign.categories.length]?.name ?? "Local business", city: run.campaign.city, phone: `+919800000${String(index).padStart(3, "0")}`, rating: 3.8 + index % 10 / 10, reviewCount: 15 + index * 7, demo: true })); await stage(runId, "FETCHING_DATASET", 30, "Generated a clearly labelled fictional demo dataset.", { datasetId: `demo-${runId}`, datasetFetchedAt: new Date() }); const leadIds = await importRecords(runId, items, {}, false); await prisma.lead.updateMany({ where: { id: { in: leadIds } }, data: { isDemo: true } }); await enrichLeads(runId, leadIds, true);
}

async function processJobs(): Promise<void> {
  const job = await claimNextJob(workerId); if (!job) return; const heartbeat = setInterval(() => void heartbeatJob(job.id, workerId), 20_000);
  try { const payload = JSON.parse(job.payload) as { campaignRunId?: string }; if (job.type === "CAMPAIGN_RUN" && payload.campaignRunId) await liveCampaignRun(payload.campaignRunId); else if (job.type === "DEMO_CAMPAIGN_RUN" && payload.campaignRunId) await demoCampaignRun(payload.campaignRunId); else if (job.type === "TEST_FAILURE") throw new Error("Simulated processor failure"); await completeJob(job.id, workerId, `Processed ${job.type}.`); }
  catch (error) { const message = error instanceof Error ? error.message : "Unknown worker error"; if (job.campaignRunId && message !== "Campaign run cancelled.") await prisma.$transaction([prisma.campaignRun.update({ where: { id: job.campaignRunId }, data: { status: "FAILED", errorDetails: message, currentMessage: message, completedAt: new Date() } }), prisma.campaignRunLog.create({ data: { campaignRunId: job.campaignRunId, level: "ERROR", stage: "FAILED", message } })]); await failJob(job.id, workerId, message); }
  finally { clearInterval(heartbeat); }
}

const timer = setInterval(() => void processJobs(), 1_000);
const shutdown = async (): Promise<void> => { running = false; clearInterval(timer); await prisma.$disconnect(); };
process.on("SIGINT", () => void shutdown()); process.on("SIGTERM", () => void shutdown());
while (running) await new Promise((resolve) => setTimeout(resolve, 60_000));
