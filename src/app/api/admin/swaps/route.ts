import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { swapChainToDomain } from "@/lib/domain/serialize";

const include = {
  course: true,
  declinedByUser: { include: { profile: true } },
  participants: {
    include: {
      user: { include: { profile: { include: { department: true } } } },
      givingSection: { include: { course: true, slots: true } },
      gettingSection: { include: { course: true, slots: true } },
    },
  },
} as const;

export const GET = handle(async (req: NextRequest) => {
  await requireRole("ADMIN");
  const status = req.nextUrl.searchParams.get("status")?.trim();

  const chains = await prisma.swapChain.findMany({
    where: status && status !== "ALL" ? { status: status as "AWAITING_CONFIRMATION" | "CONFIRMED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "EXPIRED" } : {},
    include,
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  // Admin viewer id irrelevant for isYou — pass empty string
  return NextResponse.json(chains.map((c) => swapChainToDomain(c, "__admin__")));
});
