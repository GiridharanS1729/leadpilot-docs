import { prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";

const paramsSchema = z.object({ id: z.string().min(1) });
const suggestionSchema = z.object({ text: z.string().trim().min(10).max(3000), intent: z.string().trim().min(2).max(100), recommendedAction: z.string().trim().min(2).max(200), reason: z.string().trim().min(10).max(1000) });

async function generateGeminiContinuation(conversation: { lead: { businessName: string; category: string; city: string; websiteStatus: string }; channel: string; messages: Array<{ direction: string; body: string }> }, profile: Record<string, unknown>, packageItem: { name: string; price: number; deliveryDays: number; features: string } | null): Promise<z.infer<typeof suggestionSchema>> {
  const apiKey = process.env.GEMINI_API_KEY; const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash"; if (!apiKey) throw new Error("GEMINI_API_KEY is required for live conversation replies."); const startedAt = Date.now();
  const prompt = `Write one human, natural continuation reply for the stored conversation below. Reply directly to the latest inbound message. Continue the existing conversation only: do not introduce the sender again, do not restart the pitch, and do not repeat earlier messages. Use first-person singular, keep it concise for ${conversation.channel.toLowerCase()}, acknowledge what the lead actually said, answer only with verified stored facts, and end with at most one low-pressure relevant question. Never invent results, testimonials, urgency, discounts, guarantees, client facts, or promises. Sender profile: ${JSON.stringify(profile)}. Lead: ${JSON.stringify(conversation.lead)}. Stored package: ${JSON.stringify(packageItem)}. Conversation in chronological order: ${JSON.stringify(conversation.messages)}. Return JSON containing text, intent, recommendedAction, and reason.`;
  try { const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": apiKey }, signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS ?? 60000)), body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.75, responseMimeType: "application/json", responseSchema: { type: "OBJECT", properties: { text: { type: "STRING" }, intent: { type: "STRING" }, recommendedAction: { type: "STRING" }, reason: { type: "STRING" } }, required: ["text", "intent", "recommendedAction", "reason"] } } }) }); const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } }; if (!response.ok) throw new Error(payload.error?.message ?? `Gemini request failed with status ${response.status}.`); const result = suggestionSchema.parse(JSON.parse(payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}")); await prisma.aiRequestLog.create({ data: { feature: "CONVERSATION_REPLY", provider: "GEMINI", model, promptVersion: "conversation-continuation-v1", status: "SUCCEEDED", latencyMs: Date.now() - startedAt, inputTokens: payload.usageMetadata?.promptTokenCount ?? null, outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null } }); return result; } catch (error) { await prisma.aiRequestLog.create({ data: { feature: "CONVERSATION_REPLY", provider: "GEMINI", model, promptVersion: "conversation-continuation-v1", status: "FAILED", latencyMs: Date.now() - startedAt, error: error instanceof Error ? error.message : "Gemini could not generate a conversation reply." } }); throw error; }
}

export async function conversationRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.get("/", async (request) => ok(request, await prisma.conversation.findMany({ include: { lead: { select: { id: true, businessName: true, category: true, city: true, websiteStatus: true } }, messages: { orderBy: { createdAt: "asc" } } }, orderBy: { updatedAt: "desc" } })));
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
  app.post("/:id/messages", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params); const body = z.object({ direction: z.enum(["INBOUND", "OUTBOUND"]), body: z.string().trim().min(1).max(5000) }).safeParse(request.body);
    if (!body.success) return fail(reply, request, 400, "VALIDATION_ERROR", "Enter a message and choose its direction.", body.error.flatten());
    const conversation = await prisma.conversation.findUnique({ where: { id }, include: { lead: true } });
    if (!conversation) return fail(reply, request, 404, "CONVERSATION_NOT_FOUND", "The conversation could not be found.");
    if (body.data.direction === "OUTBOUND" && ["OPTED_OUT", "DO_NOT_CONTACT"].includes(conversation.lead.consentStatus)) return fail(reply, request, 409, "CONTACT_PROHIBITED", "This lead cannot receive another message because of its consent status.");
    const message = await prisma.$transaction(async (tx) => { const now = new Date(); const value = await tx.message.create({ data: { conversationId: conversation.id, direction: body.data.direction, body: body.data.body, status: body.data.direction === "INBOUND" ? "RECEIVED" : "SENT", sentAt: body.data.direction === "OUTBOUND" ? now : null } }); await tx.conversation.update({ where: { id: conversation.id }, data: { status: "OPEN", updatedAt: now } }); await tx.lead.update({ where: { id: conversation.leadId }, data: body.data.direction === "INBOUND" ? { pipelineStage: "REPLIED", consentStatus: "REPLIED" } : { pipelineStage: "CONTACTED", consentStatus: "CONTACTED" } }); return value; });
    return reply.status(201).send(ok(request, message));
  });
  app.post("/:id/suggest", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params);
    const conversation = await prisma.conversation.findUnique({ where: { id }, include: { lead: true, messages: { orderBy: { createdAt: "asc" } } } });
    if (!conversation) return fail(reply, request, 404, "CONVERSATION_NOT_FOUND", "The conversation could not be found.");
    const latestInbound = [...conversation.messages].reverse().find((message) => message.direction === "INBOUND");
    if (!latestInbound) return fail(reply, request, 409, "INBOUND_MESSAGE_REQUIRED", "Record the lead's reply before generating a continuation.");
    const [packageItem, profileSetting] = await prisma.$transaction([prisma.servicePackage.findUnique({ where: { name: "Business Website" } }), prisma.appSetting.findUnique({ where: { key: "onboarding" } })]); const profile = profileSetting ? JSON.parse(profileSetting.value) as Record<string, unknown> : {};
    if (env.DEMO_MODE) { const lower = latestInbound.body.toLowerCase(); const text = lower.includes("price") || lower.includes("cost") ? `Thanks for getting back to me. The ${packageItem?.name ?? "Business Website"} package is ₹${packageItem?.price.toLocaleString("en-IN") ?? "18,000"}, and I can adjust the scope after understanding what you need. Would you like me to outline the pages included?` : lower.includes("portfolio") || lower.includes("example") ? `Of course. You can review my work here: ${String(profile.portfolioUrl || "the portfolio link in my profile")}. If you share the style you prefer, I can point you to the most relevant example.` : lower.includes("time") || lower.includes("when") ? `The usual delivery time for this scope is ${packageItem?.deliveryDays ?? 10} working days after I receive the required content and access. Is there a date you are aiming for?` : `Thanks for getting back to me. I understand what you mean, and I can keep the approach focused on what is most useful for ${conversation.lead.businessName}. What would you like the website to help customers do first?`; return ok(request, { text, confidence: 0.9, intent: conversation.intent ?? "UNKNOWN", recommendedAction: "CONTINUE_CONVERSATION", humanApprovalRequired: true, reason: "The continuation responds to the latest stored reply and uses only saved business details." }); }
    if (process.env.AI_PROVIDER !== "gemini") return fail(reply, request, 503, "AI_PROVIDER_UNAVAILABLE", "Configure Gemini before generating live conversation replies.");
    try { const result = await generateGeminiContinuation({ lead: { businessName: conversation.lead.businessName, category: conversation.lead.category, city: conversation.lead.city, websiteStatus: conversation.lead.websiteStatus }, channel: conversation.channel, messages: conversation.messages.map((message) => ({ direction: message.direction, body: message.body })) }, profile, packageItem); return ok(request, { ...result, confidence: 0.9, humanApprovalRequired: true }); } catch (error) { return fail(reply, request, 503, "AI_GENERATION_FAILED", error instanceof Error ? error.message : "Gemini could not generate a conversation reply."); }
  });
}
