import { describe, expect, it } from "vitest";
import { calculateLeadQuantity, scoreLead } from "./index.js";

describe("campaign lead planning", () => {
  it("converts a client target into the required raw lead quantity", () => {
    expect(calculateLeadQuantity(3, 0.1, 0.35)).toBe(86);
  });
});

describe("transparent lead scoring", () => {
  it("rewards an independent no-website business with contact evidence", () => {
    const result = scoreLead({ websiteStatus: "NO_WEBSITE", reviewCount: 45, rating: 4.6, phone: "+919800001234", whatsapp: "+919800001234", instagramUrl: null, ownerName: "Asha", locationCount: 1, businessStatus: "ACTIVE" });
    expect(result.score).toBe(67);
    expect(result.breakdown).toContainEqual({ label: "No website", points: 25 });
  });

  it("penalises a chain with a professional website", () => {
    const result = scoreLead({ websiteStatus: "PROFESSIONAL_WEBSITE", reviewCount: 100, rating: 4.8, phone: "+919800001234", whatsapp: null, instagramUrl: null, ownerName: null, locationCount: 10, businessStatus: "ACTIVE" });
    expect(result.score).toBe(0);
  });
});
