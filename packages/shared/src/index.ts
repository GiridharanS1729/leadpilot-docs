import { z } from "zod";

export const pipelineStages = [
  "NEW", "QUALIFIED", "AUDIT_READY", "CONTACT_APPROVAL", "CONTACTED", "REPLIED",
  "INTERESTED", "DISCOVERY", "MEETING_SCHEDULED", "PROPOSAL_DRAFT", "PROPOSAL_SENT",
  "NEGOTIATION", "WON", "LOST", "FOLLOW_UP_LATER", "DO_NOT_CONTACT", "ARCHIVED"
] as const;

export const websiteStatuses = [
  "NO_WEBSITE", "BROKEN_WEBSITE", "SOCIAL_ONLY", "DIRECTORY_ONLY", "PARKED_DOMAIN",
  "UNRELATED_WEBSITE", "OUTDATED_WEBSITE", "BASIC_WEBSITE", "PROFESSIONAL_WEBSITE", "UNKNOWN"
] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128)
});

export const onboardingSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  ownerName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().min(7).max(30),
  city: z.string().trim().min(2).max(100),
  portfolioUrl: z.string().url().or(z.literal("")),
  businessDescription: z.string().trim().min(10).max(1000),
  currency: z.string().length(3).default("INR"),
  timezone: z.string().min(3).default("Asia/Kolkata"),
  minimumProjectPrice: z.number().int().positive(),
  preferredProjectPrice: z.number().int().positive(),
  maximumAutomaticDiscount: z.number().min(0).max(100),
  requiredAdvancePercentage: z.number().min(0).max(100),
  defaultDeliveryDays: z.number().int().positive(),
  includedRevisions: z.number().int().min(0),
  workingDays: z.array(z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])).min(1).default(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]),
  workingHours: z.union([z.string().min(3), z.array(z.string().regex(/^([01]\d|2[0-3]):00$/)).min(1)]),
  aiProvider: z.enum(["demo", "ollama", "gemini", "openai-compatible"]),
  demoMode: z.boolean()
}).refine((data) => data.preferredProjectPrice >= data.minimumProjectPrice, {
  message: "Preferred price must be at least the minimum price.", path: ["preferredProjectPrice"]
});

export const campaignSchema = z.object({
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().min(2).max(100).default("India"),
  categories: z.array(z.string().trim().min(2).max(80)).min(1).max(20),
  monthlyClientTarget: z.number().int().min(1).max(1000),
  expectedCloseRate: z.number().gt(0).max(1),
  qualificationRate: z.number().gt(0).max(1),
  manualLeadQuantity: z.number().int().positive().nullable().optional(),
  minimumRating: z.number().min(0).max(5).nullable().optional(),
  minimumReviewCount: z.number().int().min(0).nullable().optional(),
  maximumReviewCount: z.number().int().min(0).nullable().optional(),
  maximumLocations: z.number().int().positive().default(2),
  preferredChannels: z.array(z.enum(["WHATSAPP", "INSTAGRAM", "EMAIL", "PHONE", "MANUAL"])).min(1),
  minimumLeadScore: z.number().int().min(0).max(100).default(50),
  dailyContactLimit: z.number().int().positive().max(500).default(10),
  includeBrokenWebsites: z.boolean().default(true)
});

export const updateStageSchema = z.object({ stage: z.enum(pipelineStages) });
export const generateOutreachSchema = z.object({
  channel: z.enum(["WHATSAPP", "INSTAGRAM", "EMAIL", "PHONE", "MANUAL"]),
  tone: z.enum(["PROFESSIONAL", "FRIENDLY", "DIRECT", "CONSULTATIVE", "SHORT"]).default("FRIENDLY")
});

export function calculateLeadQuantity(target: number, closeRate: number, qualificationRate: number): number {
  return Math.ceil(target / closeRate / qualificationRate);
}

export interface ScorableLead {
  websiteStatus: string;
  reviewCount: number | null;
  rating: number | null;
  phone: string | null;
  whatsapp: string | null;
  email?: string | null;
  instagramUrl: string | null;
  facebookUrl?: string | null;
  linkedinUrl?: string | null;
  ownerName: string | null;
  locationCount: number;
  businessStatus: string;
}

export function scoreLead(lead: ScorableLead): { score: number; breakdown: Array<{ label: string; points: number }> } {
  const breakdown: Array<{ label: string; points: number }> = [];
  const add = (label: string, points: number, condition: boolean): void => { if (condition) breakdown.push({ label, points }); };
  add("No website", 25, lead.websiteStatus === "NO_WEBSITE");
  add("Broken website", 20, lead.websiteStatus === "BROKEN_WEBSITE");
  add("Social-only presence", 15, lead.websiteStatus === "SOCIAL_ONLY");
  add("Directory-only presence", 12, lead.websiteStatus === "DIRECTORY_ONLY");
  add("Some customer reviews", 3, (lead.reviewCount ?? 0) >= 1 && (lead.reviewCount ?? 0) < 20);
  add("Growing review volume", 6, (lead.reviewCount ?? 0) >= 20 && (lead.reviewCount ?? 0) < 50);
  add("Strong review volume", 9, (lead.reviewCount ?? 0) >= 50 && (lead.reviewCount ?? 0) < 150);
  add("Established review volume", 12, (lead.reviewCount ?? 0) >= 150);
  add("Phone available", 6, Boolean(lead.phone));
  add("WhatsApp available", 8, Boolean(lead.whatsapp));
  add("Email available", 7, Boolean(lead.email));
  add("Instagram available", 6, Boolean(lead.instagramUrl));
  add("Facebook available", 4, Boolean(lead.facebookUrl));
  add("LinkedIn available", 3, Boolean(lead.linkedinUrl));
  add("Owner name available", 5, Boolean(lead.ownerName));
  add("Independent business", 10, lead.locationCount <= 2);
  add("Excellent rating", 10, (lead.rating ?? 0) >= 4.7);
  add("High rating", 7, (lead.rating ?? 0) >= 4.3 && (lead.rating ?? 0) < 4.7);
  add("Good rating", 4, (lead.rating ?? 0) >= 4 && (lead.rating ?? 0) < 4.3);
  add("Low rating", -5, lead.rating !== null && lead.rating < 3.5);
  const contactChannels = [lead.phone, lead.whatsapp, lead.email, lead.instagramUrl, lead.facebookUrl, lead.linkedinUrl].filter(Boolean).length;
  add("Multiple contact channels", 5, contactChannels >= 3);
  add("Professional website", -40, lead.websiteStatus === "PROFESSIONAL_WEBSITE");
  add("Chain or franchise", -50, lead.locationCount > 5);
  add("Permanently closed", -100, lead.businessStatus === "PERMANENTLY_CLOSED");
  return { score: Math.max(0, Math.min(100, breakdown.reduce((sum, item) => sum + item.points, 0))), breakdown };
}

export type ApiSuccess<T> = { data: T; meta: { requestId: string } };
export type ApiError = { error: { code: string; message: string; details: unknown }; meta: { requestId: string } };
