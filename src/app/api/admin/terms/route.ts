import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { termToAdmin } from "@/lib/domain/serialize";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

export const GET = handle(async () => {
  await requireRole("ADMIN");
  const terms = await prisma.term.findMany({ orderBy: { startDate: "desc" } });
  return NextResponse.json(terms.map(termToAdmin));
});

const createSchema = z.object({
  name: z.string().trim().min(2).max(40),
  startDate: z.string(),
  endDate: z.string(),
  swapWindowOpensAt: z.string(),
  swapWindowClosesAt: z.string(),
});

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const parsed = createSchema.parse(await req.json());

  const existing = await prisma.term.findUnique({ where: { name: parsed.name } });
  if (existing) throw new AppError("CONFLICT", 409, "A term with that name already exists.");

  const term = await prisma.term.create({
    data: {
      name: parsed.name,
      status: "UPCOMING",
      startDate: new Date(parsed.startDate),
      endDate: new Date(parsed.endDate),
      swapWindowOpen: false,
      swapWindowOpensAt: new Date(parsed.swapWindowOpensAt),
      swapWindowClosesAt: new Date(parsed.swapWindowClosesAt),
    },
  });
  await writeAudit({
    actorId: user.id,
    action: "TERM_CREATED",
    targetType: "TERM",
    targetId: term.id,
    targetLabel: term.name,
  });
  return NextResponse.json(termToAdmin(term), { status: 201 });
});
