import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { claimNextJob, enqueueJob, failJob, prisma } from "./index.js";

describe("PostgreSQL job queue", () => {
  beforeEach(async () => { await prisma.job.deleteMany(); });
  afterAll(async () => { await prisma.$disconnect(); });
  it("claims a job once and schedules exponential retry", async () => {
    await enqueueJob("TEST_FAILURE", { id: 1 }, { maxAttempts: 2 });
    const claimed = await claimNextJob("worker-test"); expect(claimed?.attempts).toBe(1); expect(await claimNextJob("worker-other")).toBeNull();
    const failed = await failJob(claimed!.id, "worker-test", "failure"); expect(failed.status).toBe("PENDING"); expect(failed.scheduledAt.getTime()).toBeGreaterThan(Date.now());
  });
  it("moves a job to dead-letter state at the attempt limit", async () => {
    const job = await enqueueJob("TEST_FAILURE", {}, { maxAttempts: 1 }); const claimed = await claimNextJob("worker-test"); expect(claimed?.id).toBe(job.id);
    expect((await failJob(job.id, "worker-test", "permanent")).status).toBe("DEAD");
  });
});
