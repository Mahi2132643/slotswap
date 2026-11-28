import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { departmentToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

export const GET = handle(async () => {
  await requireRole("ADMIN");
  const departments = await prisma.department.findMany({
    orderBy: { code: "asc" },
    include: { _count: { select: { courses: true, profiles: true } } },
  });
  return NextResponse.json(departments.map(departmentToAdmin));
});

const createSchema = z.object({
  code: z.string().trim().min(2).max(10).transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2).max(120),
});

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const parsed = createSchema.parse(await req.json());

  const existing = await prisma.department.findUnique({ where: { code: parsed.code } });
  if (existing) throw new AppError("CONFLICT", 409, "A department with that code already exists.");

  const dept = await prisma.department.create({ data: parsed });
  await writeAudit({
    actorId: user.id,
    action: "DEPARTMENT_CREATED",
    targetType: "DEPARTMENT",
    targetId: dept.id,
    targetLabel: `${dept.code} (${dept.name})`,
  });

  return NextResponse.json(departmentToAdmin({ ...dept, _count: { courses: 0, profiles: 0 } }), { status: 201 });
});
