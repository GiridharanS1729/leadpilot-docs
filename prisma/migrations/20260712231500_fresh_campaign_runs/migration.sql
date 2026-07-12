-- AlterTable
ALTER TABLE "Job" ADD COLUMN "campaignRunId" TEXT;
ALTER TABLE "Job" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "Lead" ADD COLUMN "auditGeneratedAt" DATETIME;
ALTER TABLE "Lead" ADD COLUMN "lastContactedAt" DATETIME;
ALTER TABLE "Lead" ADD COLUMN "lastRefreshedAt" DATETIME;
ALTER TABLE "Lead" ADD COLUMN "scoredAt" DATETIME;
ALTER TABLE "Lead" ADD COLUMN "sourceFetchedAt" DATETIME;
ALTER TABLE "Lead" ADD COLUMN "websiteVerifiedAt" DATETIME;

-- CreateTable
CREATE TABLE "CampaignRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT NOT NULL,
    "apifyRunId" TEXT,
    "actorId" TEXT NOT NULL,
    "inputPayload" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "currentMessage" TEXT NOT NULL DEFAULT 'Campaign run queued',
    "startedAt" DATETIME,
    "completedAt" DATETIME,
    "rawRecordsCount" INTEGER NOT NULL DEFAULT 0,
    "validRecordsCount" INTEGER NOT NULL DEFAULT 0,
    "duplicateCount" INTEGER NOT NULL DEFAULT 0,
    "qualifiedCount" INTEGER NOT NULL DEFAULT 0,
    "rejectedCount" INTEGER NOT NULL DEFAULT 0,
    "failedRecordCount" INTEGER NOT NULL DEFAULT 0,
    "websitesChecked" INTEGER NOT NULL DEFAULT 0,
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "errorDetails" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "apifyUsage" TEXT,
    "datasetId" TEXT,
    "datasetFetchedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CampaignRun_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "CampaignRunLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignRunId" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'INFO',
    "stage" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignRunLog_campaignRunId_fkey" FOREIGN KEY ("campaignRunId") REFERENCES "CampaignRun" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "LeadSourceSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leadId" TEXT NOT NULL,
    "campaignRunId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceRecordId" TEXT,
    "rawData" TEXT NOT NULL,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LeadSourceSnapshot_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeadSourceSnapshot_campaignRunId_fkey" FOREIGN KEY ("campaignRunId") REFERENCES "CampaignRun" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RawLead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "scrapeRunId" TEXT,
    "campaignRunId" TEXT,
    "source" TEXT NOT NULL,
    "sourceRecordId" TEXT,
    "rawData" TEXT NOT NULL,
    "importedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RawLead_scrapeRunId_fkey" FOREIGN KEY ("scrapeRunId") REFERENCES "ScrapeRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "RawLead_campaignRunId_fkey" FOREIGN KEY ("campaignRunId") REFERENCES "CampaignRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_RawLead" ("id", "importedAt", "rawData", "scrapeRunId", "source", "sourceRecordId") SELECT "id", "importedAt", "rawData", "scrapeRunId", "source", "sourceRecordId" FROM "RawLead";
DROP TABLE "RawLead";
ALTER TABLE "new_RawLead" RENAME TO "RawLead";
CREATE INDEX "RawLead_campaignRunId_idx" ON "RawLead"("campaignRunId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

CREATE UNIQUE INDEX "CampaignRun_apifyRunId_key" ON "CampaignRun"("apifyRunId");
CREATE UNIQUE INDEX "CampaignRun_datasetId_key" ON "CampaignRun"("datasetId");
CREATE INDEX "CampaignRun_campaignId_createdAt_idx" ON "CampaignRun"("campaignId", "createdAt");
CREATE INDEX "CampaignRun_status_idx" ON "CampaignRun"("status");
CREATE INDEX "CampaignRunLog_campaignRunId_createdAt_idx" ON "CampaignRunLog"("campaignRunId", "createdAt");
CREATE INDEX "LeadSourceSnapshot_leadId_fetchedAt_idx" ON "LeadSourceSnapshot"("leadId", "fetchedAt");
CREATE UNIQUE INDEX "LeadSourceSnapshot_campaignRunId_leadId_sourceRecordId_key" ON "LeadSourceSnapshot"("campaignRunId", "leadId", "sourceRecordId");
CREATE UNIQUE INDEX "Job_idempotencyKey_key" ON "Job"("idempotencyKey");
