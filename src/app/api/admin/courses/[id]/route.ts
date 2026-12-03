import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { courseToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

export const GET = handle(async (req: NextRequest, ctx) => {
  await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: { department: true, _count: { select: { sections: true } } },
  });
  if (!course) throw new AppError("NOT_FOUND", 404, "Course not found.");
  return NextResponse.json(courseToAdmin(course));
});

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  credits: z.number().int().min(1).max(4).optional(),
  color: z.string().optional(),
});

export const PATCH = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const parsed = patchSchema.parse(await req.json());
  const before = await prisma.course.findUnique({ where: { id } });
  if (!before) throw new AppError("NOT_FOUND", 404, "Course not found.");

  const course = await prisma.course.update({
    where: { id },
    data: parsed,
    include: { department: true, _count: { select: { sections: true } } },
  });
  await writeAudit({
    actorId: user.id,
    action: "COURSE_UPDATED",
    targetType: "COURSE",
    targetId: id,
    targetLabel: `${course.code} (${course.title})`,
    details: Object.entries(parsed).map(([field, newValue]) => ({
      field,
      oldValue: (before as Record<string, unknown>)[field],
      newValue,
    })),
  });
  return NextResponse.json(courseToAdmin(course));
});

export const DELETE = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: { _count: { select: { sections: true } } },
  });
  if (!course) throw new AppError("NOT_FOUND", 404, "Course not found.");

  // Cascade deletes sections (schema onDelete: Cascade)
  await prisma.course.delete({ where: { id } });
  await writeAudit({
    actorId: user.id,
    action: "COURSE_DELETED",
    targetType: "COURSE",
    targetId: id,
    targetLabel: `${course.code} (${course.title})`,
  });
  return NextResponse.json({ ok: true });
});
