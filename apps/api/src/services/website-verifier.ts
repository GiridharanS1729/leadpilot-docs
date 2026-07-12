import { verifyLiveWebsite, type WebsiteCheckResult } from "@leadpilot/integrations";

export type WebsiteVerificationResult = WebsiteCheckResult;

export async function assertSafeWebsiteUrl(value: string): Promise<URL> {
  const result = await verifyLiveWebsite(value, "verification target");
  if (result.errorDetails?.includes("blocked") || result.errorDetails?.includes("publicly routable") || result.errorDetails?.includes("Only public")) throw new Error(result.errorDetails);
  return new URL(value);
}

export async function verifyWebsite(urlValue: string, businessName: string): Promise<WebsiteVerificationResult> {
  return verifyLiveWebsite(urlValue, businessName);
}
