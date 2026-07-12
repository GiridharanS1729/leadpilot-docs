import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const packages = [
  { name: "Starter Website", description: "A focused one-page responsive website for a local business.", price: 10000, pages: 1, features: ["Services", "About", "Contact", "WhatsApp button", "Google Maps", "Basic SEO"], revisions: 1, deliveryDays: 7 },
  { name: "Business Website", description: "A complete multi-page presence for an established local business.", price: 18000, pages: 5, features: ["Gallery", "Testimonials", "Contact form", "WhatsApp", "Maps", "Local SEO", "Analytics"], revisions: 2, deliveryDays: 10 },
  { name: "Growth Website", description: "A larger site with catalogue and conversion workflows.", price: 30000, pages: 10, features: ["Catalogue", "Booking or enquiry workflow", "Advanced forms", "Analytics", "SEO setup"], revisions: 3, deliveryDays: 14 }
];

for (const item of packages) {
  await prisma.servicePackage.upsert({ where: { name: item.name }, create: { ...item, features: JSON.stringify(item.features) }, update: { ...item, features: JSON.stringify(item.features) } });
}

const rules: Record<string, string> = {
  currency: "INR", minimumProjectPrice: "10000", preferredProjectPrice: "18000",
  maximumAutomaticDiscountPercent: "5", minimumAdvancePercent: "50", includedRevisions: "2",
  minimumDeliveryDays: "7", maximumPaymentMilestones: "3", requireApprovalForCustomFeatures: "true",
  requireApprovalBelowMinimumPrice: "true", requireApprovalForRushDelivery: "true", requireApprovalForRefundPromises: "true"
};
for (const [key, value] of Object.entries(rules)) {
  await prisma.negotiationRule.upsert({ where: { key }, create: { key, value }, update: { value } });
}

await prisma.$disconnect();
