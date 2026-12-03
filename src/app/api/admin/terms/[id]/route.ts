import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { termToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

const patchSchema = z.object({
  status: z.enum(["ACTIVE", "UPCOMING", "ENDED"]).optional(),
  swapWindowOpen: z.boolean().optional(),
  swapWindowOpensAt: z.string().optional(),
  swapWindowClosesAt: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const PATCH = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const before = await prisma.term.findUnique({ where: { id } });
  if (!before) throw new AppError("NOT_FOUND", 404, "Term not found.");
  const parsed = patchSchema.parse(await req.json());

  const result = await prisma.$transaction(async (tx) => {
    if (parsed.status === "ACTIVE") {
      // Only one active term at a time
      await tx.term.updateMany({ where: { status: "ACTIVE", id: { not: id } }, data: { status: "ENDED" } });
    }
    return tx.term.update({
      where: { id },
      data: {
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.swapWindowOpen !== undefined ? { swapWindowOpen: parsed.swapWindowOpen } : {}),
        ...(parsed.swapWindowOpensAt ? { swapWindowOpensAt: new Date(parsed.swapWindowOpensAt) } : {}),
        ...(parsed.swapWindowClosesAt ? { swapWindowClosesAt: new Date(parsed.swapWindowClosesAt) } : {}),
        ...(parsed.startDate ? { startDate: new Date(parsed.startDate) } : {}),
        ...(parsed.endDate ? { endDate: new Date(parsed.endDate) } : {}),
      },
    });
  });

  const action =
    parsed.status === "ACTIVE"
      ? "TERM_ACTIVATED"
      : parsed.swapWindowOpen === true
        ? "SWAP_WINDOW_OPENED"
        : parsed.swapWindowOpen === false
          ? "SWAP_WINDOW_CLOSED"
          : "SETTINGS_CHANGED";
  await writeAudit({
    actorId: user.id,
    action,
    targetType: "TERM",
    targetId: id,
    targetLabel: result.name,
    details: Object.entries(parsed).map(([field, newValue]) => ({ field, oldValue: (before as Record<string, unknown>)[field], newValue })),
  });

  return NextResponse.json(termToAdmin(result));
});
