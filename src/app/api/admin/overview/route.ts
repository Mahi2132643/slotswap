import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getActiveTerm } from "@/lib/domain/context";
import { auditToAdmin } from "@/lib/domain/serialize";

export const GET = handle(async () => {
  await requireRole("ADMIN");
  const term = await getActiveTerm();

  const [
    totalStudents,
    activeStudents,
    suspendedStudents,
    unverified,
    departments,
    openRequests,
    awaitingSwaps,
    completedSwaps,
    recentAudits,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "STUDENT", status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
    prisma.user.count({ where: { emailVerifiedAt: null } }),
    prisma.department.count(),
    prisma.swapRequest.count({ where: { status: "OPEN", ...(term ? { termId: term.id } : {}) } }),
    prisma.swapChain.count({ where: { status: "AWAITING_CONFIRMATION" } }),
    prisma.swapChain.count({ where: { status: "COMPLETED" } }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  return NextResponse.json({
    counts: {
      totalStudents,
      activeStudents,
      suspendedStudents,
      unverified,
      departments,
      openRequests,
      awaitingSwaps,
      completedSwaps,
    },
    activeTerm: term
      ? {
          id: term.id,
          name: term.name,
          swapWindowOpen: term.swapWindowOpen,
          swapWindowClosesAt: term.swapWindowClosesAt.toISOString(),
        }
      : null,
    recentAudits: recentAudits.map(auditToAdmin),
  });
});
