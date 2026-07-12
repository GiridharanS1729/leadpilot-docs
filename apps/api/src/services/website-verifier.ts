import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const socialHosts = ["instagram.com", "facebook.com", "linkedin.com", "x.com"];
const directoryHosts = ["justdial.com", "indiamart.com", "yelp.com", "tripadvisor.com", "google.com"];

export interface WebsiteVerificationResult {
  status: string; confidence: number; evidence: string[]; httpStatus: number | null; finalUrl: string | null;
  domain: string | null; responseTimeMs: number | null; errorDetails: string | null;
}

function isBlockedAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const parts = address.split(".").map(Number); const [a = 0, b = 0] = parts;
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const normalized = address.toLowerCase();
  return normalized === "::" || normalized === "::1" || normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("::ffff:127.") || normalized.startsWith("::ffff:10.") || normalized.startsWith("::ffff:192.168.");
}

export async function assertSafeWebsiteUrl(value: string): Promise<URL> {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS website URLs are supported.");
  if (url.username || url.password) throw new Error("Website URLs cannot contain credentials.");
  const hostname = url.hostname.toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "metadata.google.internal" || hostname === "169.254.169.254") throw new Error("The website target is not publicly routable.");
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => isBlockedAddress(entry.address))) throw new Error("The website target resolves to a blocked network address.");
  return url;
}

async function readBounded(response: Response, maximumBytes: number): Promise<string> {
  if (!response.body) return ""; const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  while (true) { const result = await reader.read(); if (result.done) break; size += result.value.byteLength; if (size > maximumBytes) { await reader.cancel(); throw new Error("The website response exceeded the safe size limit."); } chunks.push(result.value); }
  const combined = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { combined.set(chunk, offset); offset += chunk.byteLength; } return new TextDecoder().decode(combined);
}

export async function verifyWebsite(urlValue: string, businessName: string): Promise<WebsiteVerificationResult> {
  const started = Date.now(); let url = await assertSafeWebsiteUrl(urlValue); let response: Response | null = null;
  try {
    for (let redirects = 0; redirects <= 5; redirects += 1) {
      response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(Number(process.env.WEBSITE_CHECK_TIMEOUT_MS ?? 10000)), headers: { "user-agent": "LeadPilot-Local-Website-Verifier/1.0", accept: "text/html,application/xhtml+xml" } });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("location"); if (!location || redirects === 5) throw new Error("The website exceeded the redirect limit.");
      url = await assertSafeWebsiteUrl(new URL(location, url).toString());
    }
    if (!response) throw new Error("The website did not return a response.");
    const contentType = response.headers.get("content-type") ?? ""; if (!contentType.includes("text/html")) throw new Error("The website did not return HTML content.");
    const html = await readBounded(response, Number(process.env.WEBSITE_CHECK_MAX_BYTES ?? 1_048_576)); const lower = html.toLowerCase(); const host = url.hostname.replace(/^www\./, "");
    const evidence = [`HTTP ${response.status}`, `Final host: ${host}`];
    if (socialHosts.some((domain) => host === domain || host.endsWith(`.${domain}`))) return { status: "SOCIAL_ONLY", confidence: .99, evidence: [...evidence, "The final URL is a social profile."], httpStatus: response.status, finalUrl: url.toString(), domain: host, responseTimeMs: Date.now() - started, errorDetails: null };
    if (directoryHosts.some((domain) => host === domain || host.endsWith(`.${domain}`))) return { status: "DIRECTORY_ONLY", confidence: .98, evidence: [...evidence, "The final URL is a directory or marketplace listing."], httpStatus: response.status, finalUrl: url.toString(), domain: host, responseTimeMs: Date.now() - started, errorDetails: null };
    if (!response.ok) return { status: "BROKEN_WEBSITE", confidence: .95, evidence, httpStatus: response.status, finalUrl: url.toString(), domain: host, responseTimeMs: Date.now() - started, errorDetails: `HTTP ${response.status}` };
    const parked = /domain (is )?for sale|buy this domain|parked free|sedoparking/.test(lower); const viewport = /<meta[^>]+name=["']viewport["']/i.test(html); const form = /<form\b/i.test(html); const contact = /mailto:|tel:|whatsapp|contact/.test(lower); const cta = /book now|get a quote|enquire|contact us|call now/.test(lower); const nameTokens = businessName.toLowerCase().split(/\s+/).filter((token) => token.length > 3); const matchesName = nameTokens.some((token) => lower.includes(token));
    evidence.push(viewport ? "Responsive viewport metadata found." : "Responsive viewport metadata was not found.", contact ? "Contact information or links found." : "Contact information was not detected.", form ? "A form was detected." : "No form was detected.", cta ? "A call to action was detected." : "No clear call to action was detected.");
    const status = parked ? "PARKED_DOMAIN" : !matchesName ? "UNRELATED_WEBSITE" : viewport && contact && (form || cta) ? "PROFESSIONAL_WEBSITE" : viewport ? "BASIC_WEBSITE" : "OUTDATED_WEBSITE";
    return { status, confidence: parked ? .98 : .86, evidence, httpStatus: response.status, finalUrl: url.toString(), domain: host, responseTimeMs: Date.now() - started, errorDetails: null };
  } catch (error) {
    return { status: "BROKEN_WEBSITE", confidence: .85, evidence: ["The configured website could not be safely verified."], httpStatus: response?.status ?? null, finalUrl: url.toString(), domain: url.hostname, responseTimeMs: Date.now() - started, errorDetails: error instanceof Error ? error.message : "Website verification failed." };
  }
}
