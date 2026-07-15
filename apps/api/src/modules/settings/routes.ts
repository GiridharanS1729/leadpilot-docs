import { prisma } from "@leadpilot/database";
import { encryptCredential } from "@leadpilot/integrations";
import { onboardingSchema } from "@leadpilot/shared";
import argon2 from "argon2";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";

export async function settingsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.get("/onboarding", async (request) => {
    const setting = await prisma.appSetting.findUnique({ where: { key: "onboarding" } });
    return ok(request, setting ? JSON.parse(setting.value) as unknown : null);
  });

  app.put("/onboarding", async (request, reply) => {
    const parsed = onboardingSchema.safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the onboarding details.", parsed.error.flatten());
    const currentUser = await prisma.user.findUnique({ where: { id: request.userId! } });
    if (!currentUser) return fail(reply, request, 401, "AUTHENTICATION_REQUIRED", "Log in to continue.");
    const profile = { ...parsed.data, email: parsed.data.email.toLowerCase() };
    const emailOwner = await prisma.user.findFirst({ where: { email: profile.email, NOT: { id: currentUser.id } } });
    if (emailOwner) return fail(reply, request, 409, "EMAIL_IN_USE", "That email address is already in use.");
    await prisma.$transaction([
      prisma.appSetting.upsert({ where: { key: "onboarding" }, create: { key: "onboarding", value: JSON.stringify(profile) }, update: { value: JSON.stringify(profile) } }),
      prisma.user.update({ where: { id: currentUser.id }, data: { name: profile.ownerName, email: profile.email, onboardingComplete: true } }),
      prisma.negotiationRule.upsert({ where: { key: "minimumProjectPrice" }, create: { key: "minimumProjectPrice", value: String(profile.minimumProjectPrice) }, update: { value: String(profile.minimumProjectPrice) } }),
      prisma.negotiationRule.upsert({ where: { key: "preferredProjectPrice" }, create: { key: "preferredProjectPrice", value: String(profile.preferredProjectPrice) }, update: { value: String(profile.preferredProjectPrice) } }),
      prisma.negotiationRule.upsert({ where: { key: "maximumAutomaticDiscountPercent" }, create: { key: "maximumAutomaticDiscountPercent", value: String(profile.maximumAutomaticDiscount) }, update: { value: String(profile.maximumAutomaticDiscount) } })
    ]);
    await prisma.activityLog.create({ data: { userId: currentUser.id, action: currentUser.onboardingComplete ? "SETTINGS_CHANGE" : "ONBOARDING_COMPLETE", entity: "AppSetting", entityId: "onboarding" } });
    return ok(request, profile);
  });

  app.put("/password", async (request, reply) => {
    const parsed = z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(1).max(128) }).safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Use your current password and a new password of at least 10 characters.", parsed.error.flatten());
    const user = await prisma.user.findUnique({ where: { id: request.userId! } });
    if (!user || !(await argon2.verify(user.passwordHash, parsed.data.currentPassword))) return fail(reply, request, 400, "INVALID_CURRENT_PASSWORD", "The current password is incorrect.");
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: await argon2.hash(parsed.data.newPassword, { type: argon2.argon2id }) } }),
      prisma.session.deleteMany({ where: { userId: user.id, NOT: { id: request.sessionId! } } }),
      prisma.activityLog.create({ data: { userId: user.id, action: "PASSWORD_CHANGE", entity: "User", entityId: user.id } })
    ]);
    return ok(request, { updated: true });
  });

  app.get("/ai", async (request) => {
    const credential = await prisma.integrationCredential.findUnique({ where: { provider: "GEMINI" } });
    return ok(request, { geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY || credential?.enabled) });
  });

  app.put("/ai", async (request, reply) => {
    const parsed = z.object({ geminiApiKey: z.string().trim().min(1) }).safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Enter a valid Gemini API key.", parsed.error.flatten());
    await prisma.integrationCredential.upsert({ where: { provider: "GEMINI" }, create: { provider: "GEMINI", encryptedValue: encryptCredential(parsed.data.geminiApiKey, env.CREDENTIAL_ENCRYPTION_KEY), enabled: true }, update: { encryptedValue: encryptCredential(parsed.data.geminiApiKey, env.CREDENTIAL_ENCRYPTION_KEY), enabled: true } });
    await prisma.activityLog.create({ data: { userId: request.userId, action: "SETTINGS_CHANGE", entity: "IntegrationCredential", entityId: "GEMINI", metadata: JSON.stringify({ provider: "GEMINI" }) } });
    return ok(request, { geminiKeyConfigured: true });
  });

  app.get("/apify", async (request) => {
    const setting = await prisma.appSetting.findUnique({ where: { key: "apify.configuration" } });
    const credential = await prisma.integrationCredential.findUnique({ where: { provider: "APIFY" } });
    return ok(request, { ...(setting ? JSON.parse(setting.value) as object : {}), actorId: setting ? (JSON.parse(setting.value) as { actorId?: string }).actorId : env.APIFY_ACTOR_ID, tokenConfigured: Boolean(env.APIFY_API_TOKEN || credential?.enabled) });
  });

  app.put("/apify", async (request, reply) => {
    const parsed = z.object({ apiToken: z.string().trim().min(1).optional(), actorId: z.string().trim().min(1), inputTemplate: z.record(z.string(), z.unknown()).default({ language: "en" }), categoryField: z.string().min(1).default("searchStringsArray"), cityField: z.string().min(1).default("locationQuery"), maximumResultField: z.string().min(1).default("maxCrawledPlacesPerSearch"), datasetMappings: z.record(z.string(), z.string()).default({}), contactFieldMappings: z.record(z.string(), z.string()).default({}) }).safeParse(request.body);
    if (!parsed.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the Apify configuration.", parsed.error.flatten());
    const { apiToken, ...configuration } = parsed.data;
    await prisma.$transaction([
      prisma.appSetting.upsert({ where: { key: "apify.configuration" }, create: { key: "apify.configuration", value: JSON.stringify(configuration) }, update: { value: JSON.stringify(configuration) } }),
      ...(apiToken ? [prisma.integrationCredential.upsert({ where: { provider: "APIFY" }, create: { provider: "APIFY", encryptedValue: encryptCredential(apiToken, env.CREDENTIAL_ENCRYPTION_KEY), enabled: true }, update: { encryptedValue: encryptCredential(apiToken, env.CREDENTIAL_ENCRYPTION_KEY), enabled: true } })] : [])
    ]);
    return ok(request, { ...configuration, tokenConfigured: Boolean(apiToken || env.APIFY_API_TOKEN || await prisma.integrationCredential.findUnique({ where: { provider: "APIFY" } })) });
  });
}
