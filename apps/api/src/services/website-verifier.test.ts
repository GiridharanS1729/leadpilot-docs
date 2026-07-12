import { describe, expect, it } from "vitest";
import { assertSafeWebsiteUrl } from "./website-verifier.js";

describe("website verification SSRF policy", () => {
  it.each(["http://localhost", "http://127.0.0.1", "http://169.254.169.254/latest/meta-data", "file:///etc/passwd"])("blocks unsafe target %s", async (target) => {
    await expect(assertSafeWebsiteUrl(target)).rejects.toThrow();
  });
});
