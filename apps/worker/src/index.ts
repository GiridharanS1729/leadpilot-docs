import "dotenv/config";
import { randomUUID } from "node:crypto";
import { prisma } from "@leadpilot/database";

const workerId = `worker-${randomUUID()}`;
let running = true;

async function processJobs(): Promise<void> {
  const now = new Date();
  const job = await prisma.job.findFirst({ where: { status: "PENDING", scheduledAt: { lte: now } }, orderBy: [{ priority: "desc" }, { scheduledAt: "asc" }] });
  if (!job) return;
  const locked = await prisma.job.updateMany({ where: { id: job.id, status: "PENDING" }, data: { status: "RUNNING", lockOwner: workerId, lockExpiresAt: new Date(Date.now() + 60_000), startedAt: now, attempts: { increment: 1 } } });
  if (!locked.count) return;
  try {
    await prisma.job.update({ where: { id: job.id }, data: { status: "COMPLETED", completedAt: new Date(), lockOwner: null, lockExpiresAt: null, logs: JSON.stringify(["Processed by local worker"]) } });
  } catch (error) {
    const attempts = job.attempts + 1;
    await prisma.job.update({ where: { id: job.id }, data: { status: attempts >= job.maxAttempts ? "DEAD" : "PENDING", error: error instanceof Error ? error.message : "Unknown worker error", scheduledAt: new Date(Date.now() + 2 ** attempts * 1000), lockOwner: null, lockExpiresAt: null } });
  }
}

const timer = setInterval(() => void processJobs(), 1_000);
const shutdown = async (): Promise<void> => { running = false; clearInterval(timer); await prisma.$disconnect(); };
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

while (running) await new Promise((resolve) => setTimeout(resolve, 60_000));
