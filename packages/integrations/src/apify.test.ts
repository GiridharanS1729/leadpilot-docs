import { describe, expect, it } from "vitest";
import { mapApifyRecord } from "./index.js";

describe("Apify field mapping", () => {
  it("maps configurable nested source fields without discarding the raw record", () => {
    const raw = { title: "Example Studio", location: { city: "Pune" }, contacts: { phone: "+919800000000" } };
    expect(mapApifyRecord(raw, { businessName: "title", city: "location.city", phone: "contacts.phone" })).toEqual({ businessName: "Example Studio", city: "Pune", phone: "+919800000000" });
    expect(raw.location.city).toBe("Pune");
  });
});
