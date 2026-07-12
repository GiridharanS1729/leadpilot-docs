import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/*/src/**/*.test.ts", "tests/api/**/*.test.ts"],
    exclude: ["**/node_modules/**", "tests/e2e/**"],
    sequence: { concurrent: false },
    testTimeout: 20_000
  }
});
