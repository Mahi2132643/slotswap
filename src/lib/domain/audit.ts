import { prisma } from "@/lib/prisma";

type AuditInput = {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  targetLabel: string;
  details?: unknown;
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
      action: input.action as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      targetType: input.targetType as any, // eslint-disable-line @typescript-eslint/no-explicit-any
      targetId: input.targetId ?? null,
      targetLabel: input.targetLabel,
      details: (input.details ?? undefined) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    },
  });
}
