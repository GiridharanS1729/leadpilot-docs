import type { Job } from "@prisma/client";
import { prisma } from "./index.js";

export async function enqueueJob(type: string, payload: unknown, options: { priority?: number; maxAttempts?: number; scheduledAt?: Date; campaignRunId?: string; idempotencyKey?: string } = {}): Promise<Job> {
  return prisma.job.create({ data: { type, payload: JSON.stringify(payload), priority: options.priority ?? 0, maxAttempts: options.maxAttempts ?? 3, scheduledAt: options.scheduledAt ?? new Date(), campaignRunId: options.campaignRunId ?? null, idempotencyKey: options.idempotencyKey ?? null } });
}

export async function claimNextJob(workerId: string, leaseMs = 60_000): Promise<Job | null> {
  const now = new Date();
  await prisma.job.updateMany({ where: { status: "RUNNING", lockExpiresAt: { lt: now } }, data: { status: "PENDING", lockOwner: null, lockExpiresAt: null, error: "Worker lease expired; job returned to the queue." } });
  const candidate = await prisma.job.findFirst({ where: { status: "PENDING", scheduledAt: { lte: now } }, orderBy: [{ priority: "desc" }, { scheduledAt: "asc" }] });
  if (!candidate) return null;
  const claimed = await prisma.job.updateMany({ where: { id: candidate.id, status: "PENDING" }, data: { status: "RUNNING", lockOwner: workerId, lockExpiresAt: new Date(Date.now() + leaseMs), startedAt: now, attempts: { increment: 1 } } });
  return claimed.count ? prisma.job.findUnique({ where: { id: candidate.id } }) : null;
}

export async function heartbeatJob(id: string, workerId: string, leaseMs = 60_000): Promise<boolean> {
  const result = await prisma.job.updateMany({ where: { id, status: "RUNNING", lockOwner: workerId }, data: { lockExpiresAt: new Date(Date.now() + leaseMs) } });
  return result.count === 1;
}

export async function completeJob(id: string, workerId: string, log: string): Promise<void> {
  const job = await prisma.job.findFirst({ where: { id, status: "RUNNING", lockOwner: workerId } });
  if (!job) throw new Error("The job lease is no longer owned by this worker.");
  const logs = [...(JSON.parse(job.logs) as string[]), log];
  await prisma.job.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date(), lockOwner: null, lockExpiresAt: null, logs: JSON.stringify(logs) } });
}

export async function failJob(id: string, workerId: string, error: string): Promise<Job> {
  const job = await prisma.job.findFirst({ where: { id, status: "RUNNING", lockOwner: workerId } });
  if (!job) throw new Error("The job lease is no longer owned by this worker.");
  const dead = job.attempts >= job.maxAttempts; const delay = Math.min(60 * 60 * 1000, 2 ** job.attempts * 1000);
  return prisma.job.update({ where: { id }, data: { status: dead ? "DEAD" : "PENDING", error, scheduledAt: dead ? job.scheduledAt : new Date(Date.now() + delay), lockOwner: null, lockExpiresAt: null, completedAt: dead ? new Date() : null } });
}

export async function cancelJob(id: string): Promise<Job> {
  const job = await prisma.job.findUnique({ where: { id } }); if (!job || ["COMPLETED", "DEAD", "CANCELLED"].includes(job.status)) throw new Error("Only active jobs can be cancelled.");
  return prisma.job.update({ where: { id }, data: { status: "CANCELLED", completedAt: new Date(), lockOwner: null, lockExpiresAt: null } });
}

export async function retryJob(id: string): Promise<Job> {
  const job = await prisma.job.findUnique({ where: { id } }); if (!job || !["FAILED", "DEAD", "CANCELLED"].includes(job.status)) throw new Error("Only stopped or failed jobs can be retried.");
  return prisma.job.update({ where: { id }, data: { status: "PENDING", attempts: 0, error: null, completedAt: null, scheduledAt: new Date(), lockOwner: null, lockExpiresAt: null } });
}
