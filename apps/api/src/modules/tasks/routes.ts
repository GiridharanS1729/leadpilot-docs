import { prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

const paramsSchema = z.object({ id: z.string().min(1) });
const taskSchema = z.object({ title: z.string().trim().min(2).max(200), description: z.string().trim().max(2000).optional(), priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"), dueAt: z.string().datetime().optional() });

export async function taskRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.get("/", async (request, reply) => { const query = z.object({ status: z.enum(["OPEN", "COMPLETED"]).optional() }).safeParse(request.query); if (!query.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Choose a valid task status."); return ok(request, await prisma.task.findMany({ where: query.data.status ? { status: query.data.status } : {}, include: { lead: { select: { id: true, businessName: true } }, campaign: { select: { id: true, name: true } }, proposal: { select: { id: true, number: true } } }, orderBy: [{ status: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }] })); });
  app.post("/", async (request, reply) => { const body = taskSchema.safeParse(request.body); if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Check the task details.", body.error.flatten()); return reply.status(201).send(ok(request, await prisma.task.create({ data: { title: body.data.title, description: body.data.description ?? null, priority: body.data.priority, dueAt: body.data.dueAt ? new Date(body.data.dueAt) : null } }))); });
  app.patch("/:id", async (request, reply) => { const { id } = paramsSchema.parse(request.params); const body = z.object({ status: z.enum(["OPEN", "COMPLETED"]) }).safeParse(request.body); if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Choose a valid task status."); const task = await prisma.task.findUnique({ where: { id } }); if (!task) return fail(reply, request, 404, "TASK_NOT_FOUND", "The task could not be found."); return ok(request, await prisma.task.update({ where: { id }, data: { status: body.data.status, completedAt: body.data.status === "COMPLETED" ? new Date() : null } })); });
  app.delete("/:id", async (request, reply) => { const { id } = paramsSchema.parse(request.params); const task = await prisma.task.findUnique({ where: { id } }); if (!task) return fail(reply, request, 404, "TASK_NOT_FOUND", "The task could not be found."); await prisma.task.delete({ where: { id } }); return ok(request, { deleted: true }); });
}
