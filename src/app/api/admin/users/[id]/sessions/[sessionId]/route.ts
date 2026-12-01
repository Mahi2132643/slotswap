import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

export const DELETE = handle(async (_req: NextRequest, ctx?: { params: Promise<Record<string, string>> }) => {
  const admin = await requireRole("ADMIN");
  const params = await ctx?.params;
  const userId = params?.id;
  const sessionId = params?.sessionId;
  if (!userId || !sessionId) throw new AppError("NOT_FOUND", 404, "Session not found.");

  const session = await prisma.session.findFirst({ where: { id: sessionId, userId } });
  if (!session) throw new AppError("NOT_FOUND", 404, "Session not found.");

  if (session.id === admin.session.id) {
    throw new AppError("VALIDATION_ERROR", 400, "Cannot revoke the current session.");
  }

  await prisma.session.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });

  return NextResponse.json({ message: "Session revoked." });
});
