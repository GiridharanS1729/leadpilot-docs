import { PrismaClient } from "@prisma/client";

process.loadEnvFile();

export default async function globalSetup(): Promise<void> {
  const prisma = new PrismaClient();
  await prisma.session.deleteMany();
  await prisma.project.deleteMany();
  await prisma.client.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.user.deleteMany();
  await prisma.appSetting.deleteMany({ where: { key: "onboarding" } });
  await prisma.$disconnect();
}
