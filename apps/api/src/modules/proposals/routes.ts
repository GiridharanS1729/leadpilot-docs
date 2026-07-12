import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { chromium } from "playwright";
import { z } from "zod";
import { fail, ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";

const paramsSchema = z.object({ id: z.string().min(1) });
const storage = fileURLToPath(new URL("../../../../../storage/proposals/", import.meta.url));

export async function proposalRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth);
  app.post("/leads/:id", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params);
    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) return fail(reply, request, 404, "LEAD_NOT_FOUND", "The lead could not be found.");
    const packageItem = await prisma.servicePackage.findUnique({ where: { name: "Business Website" } });
    if (!packageItem) return fail(reply, request, 500, "PACKAGE_NOT_FOUND", "Seed the default service packages and try again.");
    const rules = await prisma.negotiationRule.findMany();
    const minimum = Number(rules.find((rule) => rule.key === "minimumProjectPrice")?.value ?? 10000);
    if (packageItem.price < minimum) return fail(reply, request, 409, "NEGOTIATION_APPROVAL_REQUIRED", "The proposal price is below the configured minimum.");
    const count = await prisma.proposal.count(); const number = `LP-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;
    const content = { executiveSummary: `A professional website for ${lead.businessName}.`, currentSituation: `Stored verification status: ${lead.websiteStatus}.`, solution: packageItem.description, scope: JSON.parse(packageItem.features) as string[], timeline: `${packageItem.deliveryDays} working days`, revisions: packageItem.revisions, exclusions: ["Domain and hosting fees unless explicitly included", "Unpriced custom functionality"], clientResponsibilities: ["Provide approved content and brand assets", "Review milestones on time"] };
    const proposal = await prisma.$transaction(async (tx) => {
      const value = await tx.proposal.create({ data: { number, leadId: lead.id, servicePackageId: packageItem.id, expiresAt: new Date(Date.now() + 14 * 86400000), title: `${packageItem.name} proposal`, content: JSON.stringify(content), subtotal: packageItem.price, total: packageItem.price, advanceAmount: Math.round(packageItem.price * .5), items: { create: [{ description: packageItem.name, unitPrice: packageItem.price, total: packageItem.price }] } } });
      await tx.proposalVersion.create({ data: { proposalId: value.id, version: 1, snapshot: JSON.stringify({ ...value, content }) } });
      await tx.lead.update({ where: { id: lead.id }, data: { pipelineStage: "PROPOSAL_DRAFT", expectedValue: packageItem.price, probability: 60 } });
      return value;
    });
    return reply.status(201).send(ok(request, proposal));
  });
  app.get("/:id/pdf", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params); const proposal = await prisma.proposal.findUnique({ where: { id }, include: { lead: true, items: true } });
    if (!proposal) return fail(reply, request, 404, "PROPOSAL_NOT_FOUND", "The proposal could not be found.");
    await mkdir(storage, { recursive: true }); const path = resolve(storage, `${proposal.number}.pdf`); const content = JSON.parse(proposal.content) as Record<string, unknown>;
    const browser = await chromium.launch({ headless: true });
    try { const page = await browser.newPage(); await page.setContent(`<html><head><style>body{font:14px Arial;color:#18202b;padding:48px}h1{color:#2563eb}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #ddd}.total{font-size:20px;font-weight:bold;text-align:right}</style></head><body><h1>LeadPilot Local</h1><h2>${proposal.title}</h2><p>Proposal ${proposal.number} · Prepared for <strong>${proposal.lead.businessName}</strong></p><h3>Executive summary</h3><p>${String(content.executiveSummary)}</p><h3>Recommended solution</h3><p>${String(content.solution)}</p><table>${proposal.items.map((item) => `<tr><td>${item.description}</td><td>₹${item.total.toLocaleString("en-IN")}</td></tr>`).join("")}</table><p class="total">Total: ₹${proposal.total.toLocaleString("en-IN")}</p><p>Advance: ₹${proposal.advanceAmount.toLocaleString("en-IN")}</p></body></html>`); await page.pdf({ path, format: "A4", printBackground: true }); } finally { await browser.close(); }
    await prisma.proposal.update({ where: { id }, data: { pdfPath: path } }); const pdf = await readFile(path); return reply.type("application/pdf").header("content-disposition", `attachment; filename="${proposal.number}.pdf"`).send(pdf);
  });
  app.post("/:id/accept", async (request, reply) => {
    const { id } = paramsSchema.parse(request.params); const proposal = await prisma.proposal.findUnique({ where: { id }, include: { lead: true, servicePackage: true } });
    if (!proposal) return fail(reply, request, 404, "PROPOSAL_NOT_FOUND", "The proposal could not be found.");
    const project = await prisma.$transaction(async (tx) => {
      const client = await tx.client.upsert({ where: { leadId: proposal.leadId }, create: { leadId: proposal.leadId, name: proposal.lead.ownerName ?? proposal.lead.businessName, businessName: proposal.lead.businessName, email: proposal.lead.email, phone: proposal.lead.phone }, update: {} });
      const value = await tx.project.create({ data: { clientId: client.id, proposalId: proposal.id, servicePackageId: proposal.servicePackageId, name: `${proposal.lead.businessName} website`, scope: proposal.content, startDate: new Date(), dueDate: new Date(Date.now() + (proposal.servicePackage?.deliveryDays ?? 10) * 86400000), price: proposal.total, advance: proposal.advanceAmount, balance: proposal.total, milestones: { create: [{ title: "Requirements collected" }, { title: "Design approved" }, { title: "Website launched" }] }, payments: { create: [{ title: "Advance", amount: proposal.advanceAmount }, { title: "Final payment", amount: proposal.total - proposal.advanceAmount }] } } });
      await tx.proposal.update({ where: { id }, data: { status: "ACCEPTED", acceptedAt: new Date() } }); await tx.lead.update({ where: { id: proposal.leadId }, data: { pipelineStage: "WON", wonValue: proposal.total, probability: 100 } });
      return value;
    });
    return ok(request, project);
  });
}
