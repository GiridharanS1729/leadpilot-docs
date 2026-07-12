import { expect, test } from "@playwright/test";

test("completes the local lead acquisition approval workflow", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.getByRole("heading", { name: "Create local administrator" })).toBeVisible();
  await page.getByLabel("Full name").fill("Demo Owner");
  await page.getByLabel("Email").fill("demo.owner@example.test");
  await page.getByLabel("Password").fill("correct-horse-local");
  await page.getByRole("button", { name: "Create administrator" }).click();
  await expect(page.getByRole("heading", { name: "Store this key safely" })).toBeVisible();
  await page.getByRole("button", { name: "I saved the recovery key" }).click();

  await expect(page.getByRole("heading", { name: "Set up your workspace" })).toBeVisible();
  await page.getByLabel("Phone").fill("+919800001111");
  await page.getByRole("button", { name: "Complete setup" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: "Campaigns" }).click();
  await page.getByRole("button", { name: "Create campaign" }).first().click();
  await page.getByLabel("Campaign name").fill("Bengaluru wellness");
  await page.getByRole("button", { name: "Create campaign", exact: true }).last().click();
  await page.getByRole("button", { name: "Run campaign" }).click();
  await expect(page.getByText("Campaign run completed with fresh data.")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("link", { name: "Review discovered leads" }).click();
  await expect(page.getByRole("heading", { name: "Leads" })).toBeVisible();
  await expect(page.getByText(/20 leads/)).toBeVisible();

  await page.locator("tbody tr").first().getByRole("link", { name: /.+/ }).first().click();
  await page.getByRole("button", { name: "Verify website" }).click();
  await expect(page.getByText("Confidence").first()).toBeVisible();
  await page.getByRole("button", { name: "Rescore" }).click();
  await expect(page.getByText("Calculated from transparent LeadPilot scoring rules.")).toBeVisible();
  await page.getByRole("button", { name: "Generate audit" }).click();
  await expect(page.getByText("Detected fact", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Generate outreach" }).click();
  await expect(page.getByRole("button", { name: "Approve message" })).toBeVisible();
  await page.getByRole("button", { name: "Approve message" }).click();
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await page.getByRole("button", { name: "Simulate demo reply" }).click();
  await expect(page.getByText(/share pricing and a few examples/)).toBeVisible();
  await page.getByRole("button", { name: "Generate suggested response" }).click();
  await expect(page.getByText(/Business Website package starts/)).toBeVisible();
  await page.getByRole("button", { name: "Generate proposal" }).click();
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF" }).click();
  expect((await downloadPromise).suggestedFilename()).toMatch(/LP-.*\.pdf/);
  await page.getByRole("button", { name: "Accept and create project" }).click();
  await expect(page.getByText(/Project created:/)).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("20", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("1", { exact: true }).first()).toBeVisible();
});
