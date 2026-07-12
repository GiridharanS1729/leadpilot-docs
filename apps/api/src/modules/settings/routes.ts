import { prisma } from "@leadpilot/database";
import { onboardingSchema } from "@leadpilot/shared";
import type { FastifyInstance } from "fastify";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

export async function settingsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.get("/onboarding", async (request) => {
    const setting = await prisma.appSetting.findUnique({ where: { key: "onboarding" } });
    return ok(request, setting ? JSON.parse(setting.value) as unknown : null);
  });

  app.put("/onboarding", async (request, reply) => {
    const parsed = onboardingSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the onboarding details.", parsed.error.flatten());
    await prisma.$transaction([
      prisma.appSetting.upsert({ where: { key: "onboarding" }, create: { key: "onboarding", value: JSON.stringify(parsed.data) }, update: { value: JSON.stringify(parsed.data) } }),
      prisma.negotiationRule.upsert({ where: { key: "minimumProjectPrice" }, create: { key: "minimumProjectPrice", value: String(parsed.data.minimumProjectPrice) }, update: { value: String(parsed.data.minimumProjectPrice) } }),
      prisma.negotiationRule.upsert({ where: { key: "preferredProjectPrice" }, create: { key: "preferredProjectPrice", value: String(parsed.data.preferredProjectPrice) }, update: { value: String(parsed.data.preferredProjectPrice) } }),
      prisma.negotiationRule.upsert({ where: { key: "maximumAutomaticDiscountPercent" }, create: { key: "maximumAutomaticDiscountPercent", value: String(parsed.data.maximumAutomaticDiscount) }, update: { value: String(parsed.data.maximumAutomaticDiscount) } })
    ]);
    await prisma.activityLog.create({ data: { userId: request.userId, action: "ONBOARDING_COMPLETE", entity: "AppSetting", entityId: "onboarding" } });
    return ok(request, parsed.data);
  });
}
