import { prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";

const paramsSchema = z.object({ id: z.string().min(1) });

export async function conversationRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.get("/", async (request) => ok(request, await prisma.conversation.findMany({ include: { lead: { select: { businessName: true } }, messages: { orderBy: { createdAt: "asc" } } }, orderBy: { updatedAt: "desc" } })));
  app.post("/leads/:id/simulate-reply", async (request, reply) => {
    if (!env.DEMO_MODE) return fail(reply, request, 404, "DEMO_MODE_DISABLED", "Simulated replies are unavailable in live mode.");
    const { id } = paramsSchema.parse(request.params);
    const body = z.object({ message: z.string().trim().min(1).max(5000).default("Hi, can you share the price and some examples?") }).parse(request.body ?? {});
    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const conversation = await prisma.$transaction(async (tx) => {
      const thread = await tx.conversation.create({ data: { leadId: lead.id, channel: "WHATSAPP", unreadCount: 1, sentiment: "POSITIVE", intent: "ASKING_PRICE", buyingStage: "CONSIDERATION", summary: "The lead asked for pricing and portfolio examples." } });
      await tx.message.create({ data: { conversationId: thread.id, direction: "INBOUND", body: body.message, status: "RECEIVED" } });
      await tx.lead.update({ where: { id: lead.id }, data: { pipelineStage: "REPLIED", consentStatus: "REPLIED" } });
      await tx.notification.create({ data: { type: "REPLY_RECEIVED", title: "Reply received", message: `${lead.businessName} replied to outreach.`, entityType: "Conversation", entityId: thread.id } });
      await tx.task.create({ data: { leadId: lead.id, title: `Reply to ${lead.businessName}`, description: body.message, priority: "HIGH", dueAt: new Date(Date.now() + 86400000) } });
      return thread;
    });
    return reply.status(201).send(ok(request, conversation));
  });
  app.post("/:id/suggest", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params);
    const conversation = await prisma.conversation.findUnique({ where: { id }, include: { lead: true } });
    if (!conversation) return fail(reply, request, 404, "CONVERSATION_NOT_FOUND", "The conversation could not be found.");
    const packageItem = await prisma.servicePackage.findUnique({ where: { name: "Business Website" } });
    return ok(request, { text: `Thanks for asking. Our Business Website package starts at ₹${packageItem?.price.toLocaleString("en-IN") ?? "18,000"} and includes up to five pages, enquiry tools, local SEO setup, and two revision rounds. I can also share relevant portfolio examples. Would a 15-minute call help?`, confidence: 0.92, intent: conversation.intent ?? "UNKNOWN", recommendedAction: "SHARE_PACKAGE_AND_OFFER_MEETING", humanApprovalRequired: true, reason: "The reply asks about price; the suggestion uses the stored package price and requires approval before sending." });
  });
}
