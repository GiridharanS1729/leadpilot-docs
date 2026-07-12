import { cancelJob, enqueueJob, prisma, retryJob } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

export async function jobRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.get("/", async (request, reply) => { const query = z.object({ status: z.string().optional(), page: z.coerce.number().int().positive().default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).safeParse(request.query); if (!query.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the job filters."); const where = query.data.status ? { status: query.data.status } : {}; const [items, total] = await prisma.$transaction([prisma.job.findMany({ where, orderBy: { createdAt: "desc" }, skip: (query.data.page - 1) * query.data.pageSize, take: query.data.pageSize }), prisma.job.count({ where })]); return ok(request, { items, total }); });
  app.post("/", async (request, reply) => { const body = z.object({ type: z.string().min(2), payload: z.unknown().default({}), priority: z.number().int().default(0), maxAttempts: z.number().int().min(1).max(20).default(3) }).safeParse(request.body); if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the job details."); return reply.status(201).send(ok(request, await enqueueJob(body.data.type, body.data.payload, { priority: body.data.priority, maxAttempts: body.data.maxAttempts }))); });
  app.post("/:id/cancel", async (request, reply) => { try { return ok(request, await cancelJob(z.object({ id: z.string() }).parse(request.params).id)); } catch (error) { return fail(reply, request, 409, "JOB_NOT_CANCELLABLE", error instanceof Error ? error.message : "The job cannot be cancelled."); } });
  app.post("/:id/retry", async (request, reply) => { try { return ok(request, await retryJob(z.object({ id: z.string() }).parse(request.params).id)); } catch (error) { return fail(reply, request, 409, "JOB_NOT_RETRYABLE", error instanceof Error ? error.message : "The job cannot be retried."); } });
}
