import { prisma } from "@leadpilot/database";
import { calculateLeadQuantity, campaignSchema } from "@leadpilot/shared";
import type { FastifyInstance } from "fastify";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

export async function campaignRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.get("/", async (request) => ok(request, await prisma.campaign.findMany({
    where: { deletedAt: null }, include: { categories: true, _count: { select: { leads: true } } }, orderBy: { createdAt: "desc" }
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
}
