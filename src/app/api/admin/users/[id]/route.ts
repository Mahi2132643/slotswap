import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { formatMeUser } from "@/lib/auth/user-format";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

const patchSchema = z.object({
  studentId: z.string().trim().min(3).max(30).optional(),
  name: z.string().trim().min(2).max(80).optional(),
});

export const PATCH = handle(async (req: NextRequest, ctx?: { params: Promise<Record<string, string>> }) => {
  const { user: currentAdmin } = await requireRole("ADMIN");
  const params = await ctx?.params;
  const id = params?.id;
  if (!id) throw new AppError("NOT_FOUND", 404, "User not found.");

  const parsed = patchSchema.parse(await req.json());
  const target = await prisma.user.findUnique({ where: { id }, include: { profile: true } });
  if (!target || !target.profile) throw new AppError("NOT_FOUND", 404, "User not found.");

  if (parsed.studentId && parsed.studentId !== target.profile.studentId) {
    const dup = await prisma.profile.findUnique({ where: { studentId: parsed.studentId } });
    if (dup) throw new AppError("CONFLICT", 409, "That student ID is already in use.");
  }

  const updated = await prisma.profile.update({
    where: { userId: id },
    data: {
      ...(parsed.studentId ? { studentId: parsed.studentId } : {}),
      ...(parsed.name ? { name: parsed.name } : {}),
    },
    include: { department: true },
  });

  if (parsed.studentId) {
    await writeAudit({
      actorId: currentAdmin.id,
      action: "USER_STUDENT_ID_CHANGED",
      targetType: "USER",
      targetId: id,
      targetLabel: updated.name,
      details: [{ field: "studentId", oldValue: target.profile.studentId, newValue: parsed.studentId }],
    });
  }

  return NextResponse.json({ ...formatMeUser({ ...target, profile: updated }), activeSessionCount: 0 });
});


export const GET = handle(async (_req: NextRequest, ctx?: { params: Promise<Record<string, string>> }) => {
  await requireRole("ADMIN");
  const params = await ctx?.params;
  const id = params?.id;

  if (!id) throw new AppError("NOT_FOUND", 404, "User not found.");

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: {
        include: {
          department: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("NOT_FOUND", 404, "User not found.");
  }

  const activeSessionCount = await prisma.session.count({
    where: {
      userId: user.id,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  return NextResponse.json({
    ...formatMeUser(user),
    activeSessionCount,
  });
});

export const DELETE = handle(async (_req: NextRequest, ctx?: { params: Promise<Record<string, string>> }) => {
  const { user: currentAdmin } = await requireRole("ADMIN");
  const params = await ctx?.params;
  const id = params?.id;

  if (!id) throw new AppError("NOT_FOUND", 404, "User not found.");

  // Safety rule: Admin cannot delete themselves
  if (currentAdmin.id === id) {
    throw new AppError("FORBIDDEN", 403, "Admins cannot delete their own account.");
  }

  const targetUser = await prisma.user.findUnique({ where: { id } });
  if (!targetUser) {
    throw new AppError("NOT_FOUND", 404, "User not found.");
  }

  // Safety rule: Never allow leaving zero active admins
  if (targetUser.role === "ADMIN" && targetUser.status === "ACTIVE") {
    const activeAdminCount = await prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE" },
    });
    if (activeAdminCount <= 1) {
      throw new AppError("LAST_ADMIN", 409, "Cannot delete the last active administrator.");
    }
  }

  // Hard delete cascades to Profile, Session, AuthToken
  await prisma.user.delete({
    where: { id },
  });

  return NextResponse.json({
    message: "User deleted successfully.",
  });
});
