import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

const updateSchema = z.object({
  status: z.string().min(1),
});

export const PATCH = handle(async (req: NextRequest, ctx?: { params: Promise<Record<string, string>> }) => {
  await requireRole("ADMIN");
  const params = await ctx?.params;
  const id = params?.id;
  if (!id) throw new AppError("NOT_FOUND", 404, "Contact message not found.");

  const body = await req.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("VALIDATION_ERROR", 400, parsed.error.issues[0]?.message ?? "Invalid payload.");
  }

  const messageId = Number(id);
  if (!Number.isFinite(messageId)) throw new AppError("NOT_FOUND", 404, "Contact message not found.");

  const existing = await prisma.contactMessage.findUnique({ where: { id: messageId } });
  if (!existing) throw new AppError("NOT_FOUND", 404, "Contact message not found.");

  const updated = await prisma.contactMessage.update({
    where: { id: messageId },
    data: {
      status: parsed.data.status.toUpperCase(),
    },
  });

  return NextResponse.json({
    message: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      subject: updated.subject,
      message: updated.message,
      status: updated.status,
      createdAt: updated.createdAt,
      resolvedAt: null,
    },
  });
});
