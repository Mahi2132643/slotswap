import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { sectionToDomain } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

export const GET = handle(async (req: NextRequest) => {
  await requireRole("ADMIN");
  const courseId = req.nextUrl.searchParams.get("courseId") || undefined;
  const termId = req.nextUrl.searchParams.get("termId") || undefined;

  const sections = await prisma.section.findMany({
    where: { ...(courseId ? { courseId } : {}), ...(termId ? { termId } : {}) },
    include: { course: true, slots: true },
    orderBy: [{ courseId: "asc" }, { sectionNumber: "asc" }],
  });
  return NextResponse.json(
    sections.map((s) =>
      sectionToDomain({ ...s, course: { code: s.course.code, title: s.course.title, credits: s.course.credits, color: s.course.color } })
    )
  );
});

const slotSchema = z.object({ day: z.enum(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]), slot: z.string().min(1) });
const createSchema = z.object({
  courseId: z.string().min(1),
  termId: z.string().min(1),
  sectionNumber: z.number().int().min(1).max(99),
  facultyCode: z.string().trim().min(2).max(8).transform((v) => v.toUpperCase()),
  facultyName: z.string().trim().optional().nullable(),
  room: z.string().trim().min(1).max(20).transform((v) => v.toUpperCase()),
  totalSeats: z.number().int().min(1).max(200),
  slots: z.array(slotSchema).min(1),
});

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const parsed = createSchema.parse(await req.json());

  const course = await prisma.course.findUnique({ where: { id: parsed.courseId } });
  const term = await prisma.term.findUnique({ where: { id: parsed.termId } });
  if (!course || !term) throw new AppError("VALIDATION_ERROR", 400, "Course or term does not exist.");

  const dup = await prisma.section.findFirst({
    where: { courseId: parsed.courseId, termId: parsed.termId, sectionNumber: parsed.sectionNumber },
  });
  if (dup) throw new AppError("CONFLICT", 409, "That section number already exists for this course and term.");

  const section = await prisma.section.create({
    data: {
      courseId: parsed.courseId,
      termId: parsed.termId,
      sectionNumber: parsed.sectionNumber,
      facultyCode: parsed.facultyCode,
      facultyName: parsed.facultyName ?? null,
      room: parsed.room,
      totalSeats: parsed.totalSeats,
      seatsLeft: parsed.totalSeats,
      slots: { create: parsed.slots },
    },
    include: { course: true, slots: true },
  });

  await writeAudit({
    actorId: user.id,
    action: "SECTION_CREATED",
    targetType: "SECTION",
    targetId: section.id,
    targetLabel: `${course.code} Sec ${section.sectionNumber}`,
  });

  return NextResponse.json(
    sectionToDomain({ ...section, course: { code: section.course.code, title: section.course.title, credits: section.course.credits, color: section.course.color } }),
    { status: 201 }
  );
});
