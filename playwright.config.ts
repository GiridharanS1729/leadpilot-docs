import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:5173", trace: "on-first-retry", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "pnpm --filter @leadpilot/api dev", url: "http://localhost:4000/health", reuseExistingServer: false, timeout: 120_000 },
    { command: "pnpm --filter @leadpilot/web dev --host 127.0.0.1", url: "http://localhost:5173", reuseExistingServer: false, timeout: 120_000 }
  ]
});
