import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { courseToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

export const GET = handle(async () => {
  await requireRole("ADMIN");
  const courses = await prisma.course.findMany({
    include: {
      department: true,
      _count: { select: { sections: true } },
    },
    orderBy: { code: "asc" },
  });
  return NextResponse.json(courses.map(courseToAdmin));
});

const createSchema = z.object({
  code: z.string().trim().min(3).max(12).transform((v) => v.toUpperCase()),
  title: z.string().trim().min(2).max(160),
  departmentId: z.string().min(1),
  credits: z.number().int().min(1).max(4).default(3),
  color: z.string().default("marker-blue"),
});

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const parsed = createSchema.parse(await req.json());

  const dept = await prisma.department.findUnique({ where: { id: parsed.departmentId } });
  if (!dept) throw new AppError("VALIDATION_ERROR", 400, "Department does not exist.");
  const existing = await prisma.course.findUnique({ where: { code: parsed.code } });
  if (existing) throw new AppError("CONFLICT", 409, "A course with that code already exists.");

  const course = await prisma.course.create({
    data: parsed,
    include: { department: true, _count: { select: { sections: true } } },
  });
  await writeAudit({
    actorId: user.id,
    action: "COURSE_CREATED",
    targetType: "COURSE",
    targetId: course.id,
    targetLabel: `${course.code} (${course.title})`,
  });
  return NextResponse.json(courseToAdmin(course), { status: 201 });
});
