import { prisma } from "@/lib/prisma";

export async function getActiveTerm() {
  return prisma.term.findFirst({
    where: { status: "ACTIVE" },
    orderBy: { startDate: "desc" },
  });
}

export async function getSystemSettings() {
  const existing = await prisma.systemSettings.findUnique({ where: { id: "default" } });
  if (existing) return existing;
  return prisma.systemSettings.create({ data: { id: "default" } });
}
