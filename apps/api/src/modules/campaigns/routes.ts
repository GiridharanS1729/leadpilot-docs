import { enqueueJob, prisma } from "@leadpilot/database";
import { calculateLeadQuantity, campaignSchema } from "@leadpilot/shared";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";

const idParams = z.object({ id: z.string().min(1) });
const activeRunStatuses = ["QUEUED", "STARTING", "SCRAPING", "FETCHING_DATASET", "IMPORTING", "DEDUPLICATING", "VERIFYING_WEBSITES", "SCORING", "GENERATING_AUDITS"];

function applyCampaignInput(template: Record<string, unknown>, campaign: { city: string; state: string | null; country: string; calculatedLeadQuantity: number; manualLeadQuantity: number | null; categories: Array<{ name: string }> }, fields: { category: string; city: string; maximum: string }): Record<string, unknown> {
  return { ...template, website: "withoutWebsite", skipClosedPlaces: true, scrapeContacts: false, scrapeSocialMediaProfiles: { facebooks: true, instagrams: true, youtubes: false, tiktoks: false, twitters: false }, [fields.city]: [campaign.city, campaign.state, campaign.country].filter(Boolean).join(", "), [fields.category]: campaign.categories.map(({ name }) => name), [fields.maximum]: campaign.manualLeadQuantity ?? campaign.calculatedLeadQuantity };
}

export async function campaignRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.get("/", async (request) => ok(request, await prisma.campaign.findMany({
    where: { deletedAt: null }, include: { categories: true, _count: { select: { leads: { where: env.DEMO_MODE ? {} : { isDemo: false, websiteUrl: null, OR: [{ instagramUrl: { not: null } }, { facebookUrl: { not: null } }, { linkedinUrl: { not: null } }] } } } } }, orderBy: [{ expectedCloseRate: "desc" }, { qualificationRate: "desc" }, { createdAt: "desc" }]
  })));

  app.post("/", async (request, reply) => {
    const parsed = campaignSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the campaign details.", parsed.error.flatten());
    const data = parsed.data;
    const calculatedLeadQuantity = calculateLeadQuantity(data.monthlyClientTarget, data.expectedCloseRate, data.qualificationRate);
    const campaign = await prisma.campaign.create({ data: {
      name: data.name, city: data.city, state: data.state ?? null, country: data.country,
      monthlyClientTarget: data.monthlyClientTarget, expectedCloseRate: data.expectedCloseRate,
      qualificationRate: data.qualificationRate, calculatedLeadQuantity, manualLeadQuantity: data.manualLeadQuantity ?? null,
      minimumRating: data.minimumRating ?? null, minimumReviewCount: data.minimumReviewCount ?? null, maximumReviewCount: data.maximumReviewCount ?? null,
      maximumLocations: data.maximumLocations, preferredChannels: JSON.stringify(data.preferredChannels),
      minimumLeadScore: data.minimumLeadScore, dailyContactLimit: data.dailyContactLimit,
      includeBrokenWebsites: data.includeBrokenWebsites, categories: { create: data.categories.map((name) => ({ name })) }
    }, include: { categories: true } });
    await prisma.activityLog.create({ data: { userId: request.userId, action: "CAMPAIGN_CREATE", entity: "Campaign", entityId: campaign.id, afterState: JSON.stringify(campaign) } });
    return reply.status(201).send(ok(request, campaign));
  });

  app.get("/:id/runs", async (request) => {
    const { id } = idParams.parse(request.params);
    return ok(request, await prisma.campaignRun.findMany({ where: { campaignId: id }, orderBy: { createdAt: "desc" } }));
  });

  app.post("/:id/runs", async (request, reply) => {
    const { id } = idParams.parse(request.params);
    const campaign = await prisma.campaign.findUnique({ where: { id }, include: { categories: true } });
    if (!campaign) return fail(reply, request, 404, "CAMPAIGN_NOT_FOUND", "The campaign could not be found.");
    if (await prisma.campaignRun.findFirst({ where: { campaignId: id, status: { in: activeRunStatuses } } })) return fail(reply, request, 409, "CAMPAIGN_RUN_ACTIVE", "This campaign already has an active run.");
    if (!env.DEMO_MODE && !env.ALLOW_LIVE_SCRAPING) return fail(reply, request, 409, "LIVE_SCRAPING_DISABLED", "Live scraping is disabled.");
    const setting = await prisma.appSetting.findUnique({ where: { key: "apify.configuration" } });
    const credential = await prisma.integrationCredential.findUnique({ where: { provider: "APIFY" } });
    const configuration = setting ? JSON.parse(setting.value) as { actorId?: string; inputTemplate?: Record<string, unknown>; categoryField?: string; cityField?: string; maximumResultField?: string; datasetMappings?: Record<string, string> } : {};
    const actorId = configuration.actorId ?? env.APIFY_ACTOR_ID ?? (env.DEMO_MODE ? "demo" : "");
    if (!env.DEMO_MODE && (!(env.APIFY_API_TOKEN || credential?.enabled) || !actorId)) return fail(reply, request, 409, "APIFY_NOT_CONFIGURED", "Configure the Apify token and Actor before running this campaign.");
    const input = applyCampaignInput(configuration.inputTemplate ?? { language: "en", includeWebResults: true, scrapeContacts: true }, campaign, { category: configuration.categoryField ?? "searchStringsArray", city: configuration.cityField ?? "locationQuery", maximum: configuration.maximumResultField ?? "maxCrawledPlacesPerSearch" });
    const run = await prisma.campaignRun.create({ data: { campaignId: id, actorId, inputPayload: JSON.stringify({ actorInput: input, datasetMappings: configuration.datasetMappings ?? {} }), currentMessage: env.DEMO_MODE ? "Demo campaign run queued" : "Fresh Apify campaign run queued" } });
    await enqueueJob(env.DEMO_MODE ? "DEMO_CAMPAIGN_RUN" : "CAMPAIGN_RUN", { campaignRunId: run.id }, { campaignRunId: run.id, idempotencyKey: `campaign-run:${run.id}`, maxAttempts: 3 });
    await prisma.campaignRunLog.create({ data: { campaignRunId: run.id, stage: "QUEUED", message: "Campaign run queued for background processing." } });
    return reply.status(202).send(ok(request, run));
  });
}
