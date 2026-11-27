import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

export const GET = handle(async (req: NextRequest) => {
  await requireRole("ADMIN");
  const days = Math.min(90, Math.max(1, parseInt(req.nextUrl.searchParams.get("days") || "30", 10)));
  const since = new Date(Date.now() - days * 86400000);

  const [
    completedChains,
    twoWay,
    threeWay,
    requestsCreated,
    matched,
    confirmedCount,
    completedCount,
    cancelledCount,
    expiredCount,
    reliabilityBuckets,
    courses,
  ] = await Promise.all([
    prisma.swapChain.findMany({ where: { status: "COMPLETED", createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.swapChain.count({ where: { type: "TWO_WAY", status: "COMPLETED" } }),
    prisma.swapChain.count({ where: { type: "THREE_WAY", status: "COMPLETED" } }),
    prisma.swapRequest.count({ where: { createdAt: { gte: since } } }),
    prisma.swapRequest.count({ where: { status: { in: ["MATCHED", "AWAITING_CONFIRMATION", "COMPLETED"] } } }),
    prisma.swapChain.count({ where: { status: { in: ["CONFIRMED", "COMPLETED"] } } }),
    prisma.swapChain.count({ where: { status: "COMPLETED" } }),
    prisma.swapChain.count({ where: { status: { in: ["CANCELLED", "DECLINED"] } } }),
    prisma.swapChain.count({ where: { status: "EXPIRED" } }),
    prisma.profile.findMany({ select: { reliabilityScore: true } }),
    prisma.course.findMany({
      include: {
        _count: { select: { sections: true } },
        sections: { include: { heldInRequests: { select: { id: true, status: true } } } },
      },
    }),
  ]);

  // swapsByDay
  const dayBuckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    dayBuckets.set(`${d.getMonth() + 1}/${d.getDate()}`, 0);
  }
  for (const c of completedChains) {
    const d = c.createdAt;
    const k = `${d.getMonth() + 1}/${d.getDate()}`;
    if (dayBuckets.has(k)) dayBuckets.set(k, (dayBuckets.get(k) ?? 0) + 1);
  }

  const reliabilityDistribution = [
    { range: "90-100%", count: reliabilityBuckets.filter((r) => r.reliabilityScore >= 90).length },
    { range: "80-89%", count: reliabilityBuckets.filter((r) => r.reliabilityScore >= 80 && r.reliabilityScore < 90).length },
    { range: "70-79%", count: reliabilityBuckets.filter((r) => r.reliabilityScore >= 70 && r.reliabilityScore < 80).length },
    { range: "< 70%", count: reliabilityBuckets.filter((r) => r.reliabilityScore < 70).length },
  ];

  const mostRequestedSections = courses
    .map((c) => ({
      courseCode: c.code,
      sectionNumber: 0,
      requestCount: c.sections.reduce((sum, s) => sum + s.heldInRequests.filter((r) => r.status === "OPEN").length, 0),
      capacity: c.sections.reduce((sum, s) => sum + s.totalSeats, 0),
    }))
    .filter((c) => c.requestCount > 0)
    .sort((a, b) => b.requestCount - a.requestCount)
    .slice(0, 5);

  const unmetDemandCourses = courses
    .map((c) => ({
      courseCode: c.code,
      openRequests: c.sections.reduce((sum, s) => sum + s.heldInRequests.filter((r) => r.status === "OPEN").length, 0),
      fullSectionsCount: c.sections.filter((s) => s.seatsLeft === 0).length,
    }))
    .filter((c) => c.openRequests > 0)
    .sort((a, b) => b.openRequests - a.openRequests)
    .slice(0, 5);

  return NextResponse.json({
    swapsByDay: Array.from(dayBuckets.entries()).map(([date, count]) => ({ date, count })),
    funnel: {
      requestsCreated,
      matched,
      confirmed: confirmedCount,
      completed: completedCount,
      cancelled: cancelledCount,
      expired: expiredCount,
    },
    mostRequestedSections,
    unmetDemandCourses,
    swapTypeSplit: { twoWay, threeWay },
    reliabilityDistribution,
  });
});
