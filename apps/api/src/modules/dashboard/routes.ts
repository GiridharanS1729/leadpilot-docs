import { prisma } from "@leadpilot/database";
import type { FastifyInstance } from "fastify";
import { ok } from "../../lib/http.js";
import { requireAuth } from "../../lib/policies.js";
import { env } from "../../lib/env.js";

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.get("/", { preHandler: requireAuth }, async (request) => {
    const start = new Date();
    start.setDate(1); start.setHours(0, 0, 0, 0);
    const visibleLeadWhere = { deletedAt: null, ...(env.DEMO_MODE ? {} : { isDemo: false, websiteUrl: null, OR: [{ instagramUrl: { not: null } }, { facebookUrl: { not: null } }, { linkedinUrl: { not: null } }] }) };
    const [campaigns, leads, qualified, contacted, replied, interested, meetings, won, lost, proposalsSent, projects, followUps, failedJobs, sources, categories, cities, activity, priority] = await prisma.$transaction([
      prisma.campaign.findMany({ where: { status: "ACTIVE", deletedAt: null }, select: { monthlyClientTarget: true } }),
      prisma.lead.count({ where: visibleLeadWhere }),
      prisma.lead.count({ where: { ...visibleLeadWhere, score: { gte: 50 } } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, consentStatus: { in: ["CONTACTED", "REPLIED", "OPTED_IN"] } } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, pipelineStage: { in: ["REPLIED", "INTERESTED", "DISCOVERY", "MEETING_SCHEDULED", "PROPOSAL_DRAFT", "PROPOSAL_SENT", "NEGOTIATION", "WON"] } } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, pipelineStage: { in: ["INTERESTED", "DISCOVERY", "MEETING_SCHEDULED", "PROPOSAL_DRAFT", "PROPOSAL_SENT", "NEGOTIATION", "WON"] } } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, pipelineStage: "MEETING_SCHEDULED" } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, pipelineStage: "WON" } }),
      prisma.lead.count({ where: { ...visibleLeadWhere, pipelineStage: "LOST" } }),
      prisma.proposal.count({ where: { status: { in: ["SENT", "VIEWED", "ACCEPTED"] }, ...(env.DEMO_MODE ? {} : { lead: { isDemo: false } }) } }),
      prisma.project.findMany({ where: env.DEMO_MODE ? {} : { client: { lead: { isDemo: false } } }, select: { price: true } }),
      prisma.followUp.count({ where: { status: "PENDING", dueAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)), lte: new Date(new Date().setHours(23, 59, 59, 999)) }, ...(env.DEMO_MODE ? {} : { lead: { isDemo: false } }) } }),
      prisma.job.count({ where: { status: { in: ["FAILED", "DEAD"] } } }),
      prisma.lead.groupBy({ by: ["source"], where: visibleLeadWhere, _count: true, orderBy: { _count: { source: "desc" } } }),
      prisma.lead.groupBy({ by: ["category"], where: visibleLeadWhere, _count: true, _avg: { score: true }, orderBy: [{ _avg: { score: "desc" } }, { _count: { category: "desc" } }], take: 8 }),
      prisma.lead.groupBy({ by: ["city"], where: visibleLeadWhere, _count: true, _avg: { score: true }, orderBy: [{ _avg: { score: "desc" } }, { _count: { city: "desc" } }], take: 8 }),
      prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
      prisma.lead.findMany({ where: visibleLeadWhere, orderBy: [{ score: "desc" }, { scoreConfidence: "desc" }, { rating: "desc" }, { reviewCount: "desc" }], take: 5, select: { id: true, businessName: true, category: true, city: true, score: true, pipelineStage: true } })
    ]);
    const monthlyTarget = campaigns.reduce((sum, campaign) => sum + campaign.monthlyClientTarget, 0);
    const confirmedRevenue = projects.reduce((sum, project) => sum + project.price, 0);
    const expectedRevenue = await prisma.lead.aggregate({ _sum: { expectedValue: true }, where: { ...visibleLeadWhere, pipelineStage: { notIn: ["LOST", "ARCHIVED"] } } });
    const metrics = {
      monthlyClientTarget: monthlyTarget, clientsWon: won, remainingTarget: Math.max(0, monthlyTarget - won), leadsDiscovered: leads,
      qualifiedLeads: qualified, leadsContacted: contacted, repliesReceived: replied, interestedLeads: interested,
      meetingsScheduled: meetings, proposalsSent, dealsWon: won, dealsLost: lost, expectedRevenue: expectedRevenue._sum.expectedValue ?? 0,
      confirmedRevenue, conversionRate: leads ? won / leads : 0, replyRate: contacted ? replied / contacted : 0,
      averageDealValue: won ? confirmedRevenue / won : 0, followUpsDueToday: followUps, failedAutomationJobs: failedJobs
    };
    return ok(request, { metrics, funnel: [{ name: "Discovered", value: leads }, { name: "Qualified", value: qualified }, { name: "Contacted", value: contacted }, { name: "Replied", value: replied }, { name: "Interested", value: interested }, { name: "Proposal", value: proposalsSent }, { name: "Won", value: won }], sources, categories, cities, activity, priority, periodStart: start });
  });
}
