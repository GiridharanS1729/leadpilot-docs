-- AlterTable
ALTER TABLE "User" ADD COLUMN "onboardingComplete" BOOLEAN NOT NULL DEFAULT false;

-- Backfill existing completed profiles
UPDATE "User"
SET "onboardingComplete" = true
WHERE EXISTS (SELECT 1 FROM "AppSetting" WHERE "key" = 'onboarding');
