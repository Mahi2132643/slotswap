import { NextRequest, NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

export const PATCH = handle(async (req: NextRequest, ctx) => {
  const { user } = await requireUser();
  const { id } = await ctx!.params;
  const body = await req.json().catch(() => ({}));
  const isRead = typeof body.isRead === "boolean" ? body.isRead : true;

  const n = await prisma.notification.findUnique({ where: { id } });
  if (!n || n.userId !== user.id) throw new AppError("NOT_FOUND", 404, "Notification not found.");

  await prisma.notification.update({ where: { id }, data: { isRead } });
  return NextResponse.json({ ok: true });
});
