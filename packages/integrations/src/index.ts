import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ApifyClient } from "apify-client";
import { z } from "zod";
export * from "./website-verifier.js";

const runSchema = z.object({ id: z.string(), status: z.string(), defaultDatasetId: z.string().nullish(), startedAt: z.coerce.date().nullish(), finishedAt: z.coerce.date().nullish(), usageTotalUsd: z.number().nullish() });
export interface ApifyRunInfo { id: string; status: string; datasetId: string | null; startedAt: Date | null; finishedAt: Date | null; usageTotalUsd: number | null }

function runInfo(value: unknown): ApifyRunInfo {
  const run = runSchema.parse(value); return { id: run.id, status: run.status, datasetId: run.defaultDatasetId ?? null, startedAt: run.startedAt ?? null, finishedAt: run.finishedAt ?? null, usageTotalUsd: run.usageTotalUsd ?? null };
}

export class ApifyAdapter {
  private readonly client: ApifyClient;
  constructor(token: string) { if (!token.trim()) throw new Error("An Apify API token is required."); this.client = new ApifyClient({ token }); }
  async startActor(actorId: string, input: Record<string, unknown>): Promise<ApifyRunInfo> { return runInfo(await this.client.actor(actorId).start(input)); }
  async getRun(runId: string): Promise<ApifyRunInfo> { const run = await this.client.run(runId).get(); if (!run) throw new Error("The Apify run could not be found."); return runInfo(run); }
  async cancelRun(runId: string): Promise<ApifyRunInfo> { return runInfo(await this.client.run(runId).abort()); }
  async getDatasetItems(datasetId: string, limit = 10_000): Promise<Record<string, unknown>[]> { const result = await this.client.dataset(datasetId).listItems({ clean: true, limit }); return z.array(z.record(z.string(), z.unknown())).parse(result.items); }
}

export function mapApifyRecord(record: Record<string, unknown>, mapping: Record<string, string>): Record<string, unknown> {
  const get = (path: string): unknown => path.split(".").reduce<unknown>((value, key) => value && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined, record);
  return Object.fromEntries(Object.entries(mapping).map(([target, source]) => [target, get(source)]));
}

export function encryptCredential(value: string, keyHex: string): string {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv); const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptCredential(value: string, keyHex: string): string {
  const [iv, tag, encrypted] = value.split(".").map((part) => Buffer.from(part!, "base64url")); const decipher = createDecipheriv("aes-256-gcm", Buffer.from(keyHex, "hex"), iv!); decipher.setAuthTag(tag!);
  return Buffer.concat([decipher.update(encrypted!), decipher.final()]).toString("utf8");
}
