import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getActiveTerm } from "@/lib/domain/context";
import { sectionToDomain } from "@/lib/domain/serialize";

export const GET = handle(async (req: NextRequest) => {
  await requireUser();
  const term = await getActiveTerm();
  if (!term) return NextResponse.json([]);

  const sp = req.nextUrl.searchParams;
  const dept = sp.get("departmentId") || sp.get("departmentCode") || undefined;
  const courseCode = sp.get("courseCode") || undefined;
  const q = sp.get("q")?.trim() || undefined;

  const sections = await prisma.section.findMany({
    where: {
      termId: term.id,
      ...(dept
        ? dept.length === 2 || dept.length === 3
          ? { course: { department: { code: dept.toUpperCase() } } }
          : { course: { departmentId: dept } }
        : {}),
      ...(courseCode ? { course: { code: courseCode.toUpperCase() } } : {}),
      ...(q
        ? {
            OR: [
              { course: { code: { contains: q, mode: "insensitive" } } },
              { course: { title: { contains: q, mode: "insensitive" } } },
              { facultyCode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { course: true, slots: true },
    orderBy: [{ course: { code: "asc" } }, { sectionNumber: "asc" }],
  });

  return NextResponse.json(
    sections.map((s) =>
      sectionToDomain({
        ...s,
        course: {
          code: s.course.code,
          title: s.course.title,
          credits: s.course.credits,
          color: s.course.color,
        },
      })
    )
  );
});
