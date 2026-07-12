import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export interface WebsiteCheckResult { status: string; confidence: number; evidence: string[]; httpStatus: number | null; finalUrl: string | null; domain: string | null; responseTimeMs: number; errorDetails: string | null }

function blocked(address: string): boolean {
  if (isIP(address) === 4) { const [a = 0, b = 0] = address.split(".").map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127; }
  const value = address.toLowerCase(); return value === "::" || value === "::1" || value.startsWith("fe80:") || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("::ffff:127.") || value.startsWith("::ffff:10.") || value.startsWith("::ffff:192.168.");
}

async function safeUrl(value: string): Promise<URL> {
  const url = new URL(value); if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Only public HTTP and HTTPS URLs are supported.");
  const host = url.hostname.toLowerCase(); if (host === "localhost" || host.endsWith(".localhost") || host === "metadata.google.internal" || host === "169.254.169.254") throw new Error("The website target is not publicly routable.");
  const addresses = await lookup(host, { all: true, verbatim: true }); if (!addresses.length || addresses.some(({ address }) => blocked(address))) throw new Error("The website target resolves to a blocked network address."); return url;
}

export async function verifyLiveWebsite(value: string, businessName: string): Promise<WebsiteCheckResult> {
  const started = Date.now(); let url: URL | null = null; let response: Response | null = null;
  try {
    url = await safeUrl(value); const maxRedirects = Number(process.env.WEBSITE_CHECK_MAX_REDIRECTS ?? 5);
    for (let count = 0; count <= maxRedirects; count += 1) { response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(Number(process.env.WEBSITE_CHECK_TIMEOUT_MS ?? 15000)), headers: { "user-agent": process.env.WEBSITE_CHECK_USER_AGENT ?? "LeadPilot-Local-Website-Verifier/1.0", accept: "text/html" } }); if (![301, 302, 303, 307, 308].includes(response.status)) break; const location = response.headers.get("location"); if (!location || count === maxRedirects) throw new Error("The website exceeded the redirect limit."); url = await safeUrl(new URL(location, url).toString()); }
    if (!response || !url) throw new Error("The website did not return a response."); const length = Number(response.headers.get("content-length") ?? 0); if (length > Number(process.env.WEBSITE_CHECK_MAX_BYTES ?? 1048576)) throw new Error("The website response exceeded the safe size limit.");
    const html = (await response.text()).slice(0, Number(process.env.WEBSITE_CHECK_MAX_BYTES ?? 1048576)); const lower = html.toLowerCase(); const host = url.hostname.replace(/^www\./, ""); const evidence = [`HTTP ${response.status}`, `Final host: ${host}`];
    const social = ["instagram.com", "facebook.com", "linkedin.com", "x.com"].some((name) => host === name || host.endsWith(`.${name}`)); const directory = ["justdial.com", "indiamart.com", "yelp.com", "tripadvisor.com", "google.com"].some((name) => host === name || host.endsWith(`.${name}`));
    const matches = businessName.toLowerCase().split(/\s+/).filter((token) => token.length > 3).some((token) => lower.includes(token)); const parked = /domain (is )?for sale|buy this domain|parked free|sedoparking/.test(lower); const viewport = /<meta[^>]+name=["']viewport["']/i.test(html); const contact = /mailto:|tel:|whatsapp|contact/.test(lower);
    const status = social ? "SOCIAL_ONLY" : directory ? "DIRECTORY_ONLY" : !response.ok ? "BROKEN_WEBSITE" : parked ? "PARKED_DOMAIN" : !matches ? "UNRELATED_WEBSITE" : viewport && contact ? "PROFESSIONAL_WEBSITE" : viewport ? "BASIC_WEBSITE" : "OUTDATED_WEBSITE";
    return { status, confidence: .9, evidence, httpStatus: response.status, finalUrl: url.toString(), domain: host, responseTimeMs: Date.now() - started, errorDetails: response.ok ? null : `HTTP ${response.status}` };
  } catch (error) { return { status: "BROKEN_WEBSITE", confidence: .85, evidence: ["The website could not be safely verified."], httpStatus: response?.status ?? null, finalUrl: url?.toString() ?? null, domain: url?.hostname ?? null, responseTimeMs: Date.now() - started, errorDetails: error instanceof Error ? error.message : "Website verification failed." }; }
}
