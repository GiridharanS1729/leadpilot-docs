import { prisma } from "@leadpilot/database";
import { buildApp } from "./app.js";
import { env } from "./lib/env.js";

const app = await buildApp();

const shutdown = async (): Promise<void> => {
  await app.close();
  await prisma.$disconnect();
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

await app.listen({ host: env.API_HOST, port: env.API_PORT });
