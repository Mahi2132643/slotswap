import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getActiveTerm } from "@/lib/domain/context";
import { sectionToDomain, enrollmentToDomain } from "@/lib/domain/serialize";
import { AppError } from "@/lib/errors";

const addSchema = z.object({ sectionId: z.string().min(1) });

export const GET = handle(async () => {
  const { user } = await requireUser();
  const term = await getActiveTerm();
  if (!term) return NextResponse.json([]);

  const enrollments = await prisma.enrollment.findMany({
    where: { userId: user.id, termId: term.id },
    include: { section: { include: { course: true, slots: true } } },
    orderBy: { enrolledAt: "asc" },
  });

  return NextResponse.json(enrollments.map(enrollmentToDomain));
});

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireUser();
  const term = await getActiveTerm();
  if (!term) throw new AppError("NOT_FOUND", 404, "No active term.");

  const body = await req.json();
  const { sectionId } = addSchema.parse(body);

  const section = await prisma.section.findUnique({
    where: { id: sectionId },
    include: { course: true, slots: true },
  });
  if (!section || section.termId !== term.id) {
    throw new AppError("NOT_FOUND", 404, "Section not found in the active term.");
  }

  const existingSameCourse = await prisma.enrollment.findFirst({
    where: { userId: user.id, termId: term.id, section: { courseId: section.courseId } },
  });
  if (existingSameCourse) {
    throw new AppError("CONFLICT", 409, "You are already enrolled in another section of this course.");
  }

  // Clash check against existing enrollments
  const current = await prisma.enrollment.findMany({
    where: { userId: user.id, termId: term.id },
    include: { section: { include: { slots: true } } },
  });
  for (const enr of current) {
    const clash = section.slots.some((sl) =>
      enr.section.slots.some((x) => x.day === sl.day && x.slot === sl.slot)
    );
    if (clash) {
      throw new AppError("CONFLICT", 409, `Clashes with ${enr.section.id} on ${section.slots[0]?.day} ${section.slots[0]?.slot}.`);
    }
  }

  const enrollment = await prisma.enrollment.create({
    data: { userId: user.id, sectionId, termId: term.id },
    include: { section: { include: { course: true, slots: true } } },
  });

  return NextResponse.json({
    id: enrollment.id,
    section: sectionToDomain(enrollment.section),
    enrolledAt: enrollment.enrolledAt.toISOString(),
  });
});

export const DELETE = handle(async (req: NextRequest) => {
  const { user } = await requireUser();
  const enrollmentId = req.nextUrl.searchParams.get("enrollmentId");
  if (!enrollmentId) throw new AppError("VALIDATION_ERROR", 400, "enrollmentId is required.");

  const enr = await prisma.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!enr || enr.userId !== user.id) {
    throw new AppError("NOT_FOUND", 404, "Enrollment not found.");
  }
  await prisma.enrollment.delete({ where: { id: enrollmentId } });
  return NextResponse.json({ ok: true });
});
