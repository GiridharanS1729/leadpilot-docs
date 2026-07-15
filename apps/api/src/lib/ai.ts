import { prisma } from "@leadpilot/database";
import { decryptCredential } from "@leadpilot/integrations";
import type { z } from "zod";
import { env } from "./env.js";

interface StructuredAiOptions<T> {
  feature: string;
  promptVersion: string;
  prompt: string;
  schema: z.ZodType<T>;
  geminiResponseSchema: Record<string, unknown>;
  temperature: number;
}

interface StructuredAiResult<T> {
  data: T;
  provider: "GEMINI" | "OLLAMA";
  model: string;
}

const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message : fallback;

async function configuredProvider(): Promise<string> {
  const setting = await prisma.appSetting.findUnique({ where: { key: "onboarding" } });
  if (!setting) return process.env.AI_PROVIDER ?? "gemini";
  const profile = JSON.parse(setting.value) as { aiProvider?: string };
  return profile.aiProvider ?? process.env.AI_PROVIDER ?? "gemini";
}

async function geminiApiKey(): Promise<string> {
  const credential = await prisma.integrationCredential.findUnique({ where: { provider: "GEMINI" } });
  if (credential?.enabled) return decryptCredential(credential.encryptedValue, env.CREDENTIAL_ENCRYPTION_KEY);
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  throw new Error("A Gemini API key is not configured.");
}

async function logRequest(data: { feature: string; provider: string; model: string; promptVersion: string; status: string; latencyMs: number; inputTokens?: number | null; outputTokens?: number | null; error?: string }): Promise<void> {
  await prisma.aiRequestLog.create({ data });
}

async function generateWithGemini<T>(options: StructuredAiOptions<T>): Promise<StructuredAiResult<T>> {
  const startedAt = Date.now();
  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
  try {
    const apiKey = await geminiApiKey();
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS ?? 60000)),
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: options.prompt }] }], generationConfig: { temperature: options.temperature, responseMimeType: "application/json", responseSchema: options.geminiResponseSchema } })
    });
    const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>; usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message ?? `Gemini request failed with status ${response.status}.`);
    const data = options.schema.parse(JSON.parse(payload.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}"));
    await logRequest({ feature: options.feature, provider: "GEMINI", model, promptVersion: options.promptVersion, status: "SUCCEEDED", latencyMs: Date.now() - startedAt, inputTokens: payload.usageMetadata?.promptTokenCount ?? null, outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null });
    return { data, provider: "GEMINI", model };
  } catch (error) {
    await logRequest({ feature: options.feature, provider: "GEMINI", model, promptVersion: options.promptVersion, status: "FAILED", latencyMs: Date.now() - startedAt, error: errorMessage(error, "Gemini generation failed.") });
    throw error;
  }
}

async function generateWithOllama<T>(options: StructuredAiOptions<T>): Promise<StructuredAiResult<T>> {
  const startedAt = Date.now();
  const model = process.env.OLLAMA_MODEL ?? "llama3.2";
  const baseUrl = (process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434").replace(/\/$/, "");
  try {
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS ?? 60000)),
      body: JSON.stringify({ model, prompt: options.prompt, stream: false, format: "json", options: { temperature: options.temperature, num_predict: Number(process.env.AI_MAX_TOKENS ?? 2048) } })
    });
    const payload = await response.json() as { response?: string; prompt_eval_count?: number; eval_count?: number; error?: string };
    if (!response.ok || payload.error) throw new Error(payload.error ?? `Ollama request failed with status ${response.status}.`);
    const data = options.schema.parse(JSON.parse(payload.response ?? "{}"));
    await logRequest({ feature: options.feature, provider: "OLLAMA", model, promptVersion: options.promptVersion, status: "SUCCEEDED", latencyMs: Date.now() - startedAt, inputTokens: payload.prompt_eval_count ?? null, outputTokens: payload.eval_count ?? null });
    return { data, provider: "OLLAMA", model };
  } catch (error) {
    const message = errorMessage(error, "Ollama generation failed.");
    const failure = /fetch failed|econnrefused|not found|404|cannot connect/i.test(message) ? new Error("Ollama is not available. Run `ai` in Terminal, then try again.") : error;
    await logRequest({ feature: options.feature, provider: "OLLAMA", model, promptVersion: options.promptVersion, status: "FAILED", latencyMs: Date.now() - startedAt, error: errorMessage(failure, message) });
    throw failure;
  }
}

export async function generateStructuredAi<T>(options: StructuredAiOptions<T>): Promise<StructuredAiResult<T>> {
  const provider = await configuredProvider();
  if (provider === "ollama") return generateWithOllama(options);
  if (provider !== "gemini") throw new Error("Configure Gemini or Ollama before generating live AI content.");
  try {
    return await generateWithGemini(options);
  } catch (geminiError) {
    try {
      return await generateWithOllama(options);
    } catch (ollamaError) {
      throw new Error(`Gemini failed (${errorMessage(geminiError, "unknown error")}) and Ollama fallback failed (${errorMessage(ollamaError, "unknown error")}).`);
    }
  }
}
