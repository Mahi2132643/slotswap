import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

const schema = z.object({ reason: z.string().trim().min(3).max(300) });

export const POST = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const { reason } = schema.parse(await req.json());

  const chain = await prisma.swapChain.findUnique({
    where: { id },
    include: { participants: true, course: true },
  });
  if (!chain) throw new AppError("NOT_FOUND", 404, "Swap not found.");
  if (chain.status !== "AWAITING_CONFIRMATION" && chain.status !== "CONFIRMED") {
    throw new AppError("CONFLICT", 409, "This swap cannot be force-cancelled.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.swapChain.update({ where: { id }, data: { status: "CANCELLED", cancelReason: reason } });
    for (const p of chain.participants) {
      await tx.swapParticipant.updateMany({ where: { swapChainId: id, userId: p.userId }, data: { status: "DECLINED" } });
      if (p.requestId) {
        await tx.swapRequest.update({ where: { id: p.requestId }, data: { status: "OPEN", matchedSwapId: null } });
        await tx.swapRequestEvent.create({ data: { requestId: p.requestId, event: `Swap force-cancelled by admin: ${reason}` } });
      }
      await tx.notification.create({
        data: {
          userId: p.userId,
          type: "CHAIN_CANCELLED",
          title: `${chain.course.code} swap cancelled by admin`,
          description: reason,
          link: `/requests`,
        },
      });
    }
  });

  await writeAudit({
    actorId: user.id,
    action: "SWAP_FORCE_CANCELLED",
    targetType: "SWAP",
    targetId: id,
    targetLabel: `${chain.course.code} ${chain.type}`,
    details: [{ summary: reason }],
  });

  return NextResponse.json({ ok: true });
});
