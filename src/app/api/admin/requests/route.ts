import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { requestToDomain } from "@/lib/domain/serialize";
import { userToAdminUser } from "@/lib/domain/serialize";

export const GET = handle(async (req: NextRequest) => {
  await requireRole("ADMIN");
  const status = req.nextUrl.searchParams.get("status")?.trim();

  const requests = await prisma.swapRequest.findMany({
    where: status && status !== "ALL" ? { status: status as "OPEN" | "MATCHED" | "AWAITING_CONFIRMATION" | "COMPLETED" | "CANCELLED" } : {},
    include: {
      user: { include: { profile: { include: { department: true } } } },
      heldSection: { include: { course: true, slots: true } },
      wantedTargets: { include: { section: { include: { course: true, slots: true } } } },
      events: { orderBy: { createdAt: "asc" } },
      matchedSwap: true,
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  return NextResponse.json(
    requests.map((r) => ({
      ...requestToDomain(r),
      student: userToAdminUser(r.user),
      matchedSwapStatus: r.matchedSwap?.status ?? null,
    }))
  );
});
