import "dotenv/config";
import { randomUUID } from "node:crypto";
import { claimNextJob, completeJob, failJob, heartbeatJob, prisma } from "@leadpilot/database";

const workerId = `worker-${randomUUID()}`;
let running = true;

async function processJobs(): Promise<void> {
  const job = await claimNextJob(workerId);
  if (!job) return;
  const heartbeat = setInterval(() => void heartbeatJob(job.id, workerId), 20_000);
  try {
    const payload = JSON.parse(job.payload) as unknown;
    if (job.type === "TEST_FAILURE") throw new Error("Simulated processor failure");
    await completeJob(job.id, workerId, `Processed ${job.type} with payload ${JSON.stringify(payload).slice(0, 200)}`);
  } catch (error) {
    await failJob(job.id, workerId, error instanceof Error ? error.message : "Unknown worker error");
  } finally { clearInterval(heartbeat); }
}

const timer = setInterval(() => void processJobs(), 1_000);
const shutdown = async (): Promise<void> => { running = false; clearInterval(timer); await prisma.$disconnect(); };
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

while (running) await new Promise((resolve) => setTimeout(resolve, 60_000));
