import { enqueueJob, prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { env } from "../../lib/env.js";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

const paramsSchema = z.object({ runId: z.string().min(1) });
const terminalStatuses = ["COMPLETED", "PARTIALLY_COMPLETED", "FAILED", "CANCELLED"];

export async function campaignRunRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);

  app.get("/", async (request) => {
    const runs = await prisma.campaignRun.findMany({ include: { campaign: { select: { id: true, name: true, city: true, categories: { select: { name: true } } } }, _count: { select: { sourceSnapshots: true } } }, orderBy: { createdAt: "asc" } });
    const runCounts = new Map<string, number>(); const history = runs.map((run) => { const runNumber = (runCounts.get(run.campaignId) ?? 0) + 1; runCounts.set(run.campaignId, runNumber); return { ...run, runNumber }; }).reverse();
    return ok(request, history);
  });

  app.get("/:runId", async (request, reply) => {
    const { runId } = paramsSchema.parse(request.params);
    const run = await prisma.campaignRun.findUnique({ where: { id: runId }, include: { campaign: { select: { id: true, name: true } } } });
    return run ? ok(request, run) : fail(reply, request, 404, "CAMPAIGN_RUN_NOT_FOUND", "The campaign run could not be found.");
  });

  app.get("/:runId/progress", async (request, reply) => {
    const { runId } = paramsSchema.parse(request.params);
    const run = await prisma.campaignRun.findUnique({ where: { id: runId }, select: { id: true, status: true, progressPercent: true, currentMessage: true, rawRecordsCount: true, recordsProcessed: true, duplicateCount: true, websitesChecked: true, qualifiedCount: true, failedRecordCount: true, startedAt: true, completedAt: true, updatedAt: true } });
    return run ? ok(request, run) : fail(reply, request, 404, "CAMPAIGN_RUN_NOT_FOUND", "The campaign run could not be found.");
  });

  app.get("/:runId/logs", async (request) => {
    const { runId } = paramsSchema.parse(request.params);
    return ok(request, await prisma.campaignRunLog.findMany({ where: { campaignRunId: runId }, orderBy: { createdAt: "asc" } }));
  });

  app.post("/:runId/cancel", async (request, reply) => {
    const { runId } = paramsSchema.parse(request.params);
    const run = await prisma.campaignRun.findUnique({ where: { id: runId } });
    if (!run) return fail(reply, request, 404, "CAMPAIGN_RUN_NOT_FOUND", "The campaign run could not be found.");
    if (terminalStatuses.includes(run.status)) return fail(reply, request, 409, "CAMPAIGN_RUN_STOPPED", "This campaign run has already stopped.");
    await prisma.$transaction([
      prisma.campaignRun.update({ where: { id: runId }, data: { status: "CANCELLED", currentMessage: "Cancellation requested", completedAt: new Date() } }),
      prisma.job.updateMany({ where: { campaignRunId: runId, status: { in: ["PENDING", "RUNNING"] } }, data: { status: "CANCELLED", completedAt: new Date(), lockOwner: null, lockExpiresAt: null } }),
      prisma.campaignRunLog.create({ data: { campaignRunId: runId, stage: "CANCELLED", message: "Campaign run cancelled by the user." } })
    ]);
    return ok(request, { cancelled: true });
  });

  app.post("/:runId/retry", async (request, reply) => {
    const { runId } = paramsSchema.parse(request.params);
    const original = await prisma.campaignRun.findUnique({ where: { id: runId } });
    if (!original || !terminalStatuses.includes(original.status)) return fail(reply, request, 409, "CAMPAIGN_RUN_NOT_RETRYABLE", "Only stopped campaign runs can be retried.");
    const retry = await prisma.campaignRun.create({ data: { campaignId: original.campaignId, actorId: original.actorId, inputPayload: original.inputPayload, retryCount: original.retryCount + 1, currentMessage: env.DEMO_MODE ? "Demo campaign run queued" : "Fresh Apify campaign run queued" } });
    await enqueueJob(env.DEMO_MODE ? "DEMO_CAMPAIGN_RUN" : "CAMPAIGN_RUN", { campaignRunId: retry.id }, { campaignRunId: retry.id, idempotencyKey: `campaign-run:${retry.id}` });
    return reply.status(201).send(ok(request, retry));
  });

  app.delete("/:runId", async (request, reply) => {
    const { runId } = paramsSchema.parse(request.params);
    const run = await prisma.campaignRun.findUnique({ where: { id: runId } });
    if (!run) return fail(reply, request, 404, "CAMPAIGN_RUN_NOT_FOUND", "The campaign run could not be found.");
    if (!terminalStatuses.includes(run.status)) return fail(reply, request, 409, "CAMPAIGN_RUN_ACTIVE", "Stop this campaign run before deleting its history.");
    await prisma.$transaction([prisma.activityLog.create({ data: { userId: request.userId, action: "CAMPAIGN_RUN_DELETE", entity: "CampaignRun", entityId: runId, beforeState: JSON.stringify(run) } }), prisma.job.deleteMany({ where: { campaignRunId: runId } }), prisma.rawLead.deleteMany({ where: { campaignRunId: runId } }), prisma.campaignRun.delete({ where: { id: runId } })]);
    return ok(request, { deleted: true });
  });
}
