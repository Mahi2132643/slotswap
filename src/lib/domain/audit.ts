import { prisma } from "@/lib/prisma";

type AuditInput = {
  actorId: string;
  action: any;
  targetType: any;
  targetId?: string;
  targetLabel: string;
  details?: any;
};

export async function writeAudit(input: AuditInput) {
  const actor = await prisma.user.findUnique({
    where: { id: input.actorId },
    include: { profile: true },
  });
  return prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      actorName: actor?.profile?.name ?? actor?.email ?? "Unknown",
      actorRole: actor?.role ?? "ADMIN",
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      targetLabel: input.targetLabel,
      details: input.details ?? undefined,
    },
  });
}
