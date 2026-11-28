import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

const patchSchema = z.object({ name: z.string().trim().min(2).max(120) });

export const PATCH = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;
  const parsed = patchSchema.parse(await req.json());

  const dept = await prisma.department.findUnique({ where: { id } });
  if (!dept) throw new AppError("NOT_FOUND", 404, "Department not found.");

  const updated = await prisma.department.update({ where: { id }, data: { name: parsed.name } });
  await writeAudit({
    actorId: user.id,
    action: "DEPARTMENT_UPDATED",
    targetType: "DEPARTMENT",
    targetId: id,
    targetLabel: `${updated.code} (${updated.name})`,
    details: [{ field: "name", oldValue: dept.name, newValue: updated.name }],
  });
  return NextResponse.json({ ok: true });
});

export const DELETE = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireRole("ADMIN");
  const { id } = await ctx!.params;

  const dept = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { courses: true, profiles: true } } },
  });
  if (!dept) throw new AppError("NOT_FOUND", 404, "Department not found.");
  if (dept._count.courses > 0 || dept._count.profiles > 0) {
    throw new AppError("CONFLICT", 409, "Cannot delete a department that has courses or students.");
  }

  await prisma.department.delete({ where: { id } });
  await writeAudit({
    actorId: user.id,
    action: "DEPARTMENT_DELETED",
    targetType: "DEPARTMENT",
    targetId: id,
    targetLabel: `${dept.code} (${dept.name})`,
  });
  return NextResponse.json({ ok: true });
});
