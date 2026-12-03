import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getSystemSettings } from "@/lib/domain/context";
import { settingsToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";

export const GET = handle(async () => {
  await requireRole("ADMIN");
  return NextResponse.json(settingsToAdmin(await getSystemSettings()));
});

const patchSchema = z.object({
  confirmationTimeLimitHours: z.number().int().min(1).max(72).optional(),
  maxChainLength: z.number().int().min(2).max(3).optional(),
  allowMultiWaySwapsGlobally: z.boolean().optional(),
  maxOpenRequestsPerStudent: z.number().int().min(1).max(10).optional(),
  pointsLostOnCancelAfterConfirm: z.number().int().min(0).max(50).optional(),
  pointsLostOnDecline: z.number().int().min(0).max(20).optional(),
  minScoreForMatching: z.number().int().min(0).max(100).optional(),
  allowedEmailDomains: z.array(z.string()).optional(),
  requireVerifiedEmail: z.boolean().optional(),
  sessionLengthDays: z.number().int().min(1).max(30).optional(),
  reminderHoursBeforeExpiry: z.number().int().min(1).max(24).optional(),
});

export const PATCH = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const before = await getSystemSettings();
  const parsed = patchSchema.parse(await req.json());

  const updated = await prisma.systemSettings.update({ where: { id: "default" }, data: parsed });
  await writeAudit({
    actorId: user.id,
    action: "SETTINGS_CHANGED",
    targetType: "SETTINGS",
    targetId: "default",
    targetLabel: "Matching Rules",
    details: Object.entries(parsed).map(([field, newValue]) => ({ field, oldValue: (before as Record<string, unknown>)[field], newValue })),
  });
  return NextResponse.json(settingsToAdmin(updated));
});
