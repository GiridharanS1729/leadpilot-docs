import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { env } from "./lib/env.js";
import { authRoutes } from "./modules/auth/routes.js";
import { campaignRoutes } from "./modules/campaigns/routes.js";
import { campaignRunRoutes } from "./modules/campaign-runs/routes.js";
import { conversationRoutes } from "./modules/conversations/routes.js";
import { dashboardRoutes } from "./modules/dashboard/routes.js";
import { jobRoutes } from "./modules/jobs/routes.js";
import { leadRoutes } from "./modules/leads/routes.js";
import { proposalRoutes } from "./modules/proposals/routes.js";
import { scrapeRunRoutes } from "./modules/scrape-runs/routes.js";
import { settingsRoutes } from "./modules/settings/routes.js";
import { taskRoutes } from "./modules/tasks/routes.js";
import { authPlugin } from "./plugins/auth.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: { redact: ["req.headers.authorization", "req.headers.cookie", "body.password", "body.apiKey", "body.geminiApiKey", "body.token"] }, bodyLimit: 1_048_576, requestIdHeader: "x-request-id" });
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, { origin: env.WEB_ORIGIN, credentials: true });
  await app.register(cookie, { secret: env.SESSION_SECRET });
  await app.register(rateLimit, { global: false, max: 100, timeWindow: "1 minute" });
  await app.register(swagger, { openapi: { info: { title: "LeadPilot Local API", version: "0.1.0" } } });
  await app.register(swaggerUi, { routePrefix: "/docs" });
  await app.register(authPlugin);

  app.get("/health", async () => ({ status: "ok", mode: env.DEMO_MODE ? "demo" : "live" }));
  await app.register(authRoutes, { prefix: "/api/v1/auth" });
  await app.register(settingsRoutes, { prefix: "/api/v1/settings" });
  await app.register(campaignRoutes, { prefix: "/api/v1/campaigns" });
  await app.register(campaignRunRoutes, { prefix: "/api/v1/campaign-runs" });
  await app.register(leadRoutes, { prefix: "/api/v1/leads" });
  await app.register(conversationRoutes, { prefix: "/api/v1/conversations" });
  await app.register(proposalRoutes, { prefix: "/api/v1/proposals" });
  await app.register(dashboardRoutes, { prefix: "/api/v1/dashboard" });
  await app.register(jobRoutes, { prefix: "/api/v1/jobs" });
  await app.register(scrapeRunRoutes, { prefix: "/api/v1/scrape-runs" });
  await app.register(taskRoutes, { prefix: "/api/v1/tasks" });

  app.setNotFoundHandler((request, reply) => reply.status(404).send({ error: { code: "ROUTE_NOT_FOUND", message: "The requested endpoint does not exist.", details: null }, meta: { requestId: request.id } }));
  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const validation = error instanceof ZodError ? error.flatten() : null;
    reply.status(error.statusCode && error.statusCode < 500 ? error.statusCode : 500).send({ error: { code: validation ? "VALIDATION_ERROR" : "INTERNAL_ERROR", message: validation ? "Check the submitted values." : "The request could not be completed.", details: validation }, meta: { requestId: request.id } });
  });
  return app;
}
