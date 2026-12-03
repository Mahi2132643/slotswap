import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import { requireRole } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { getActiveTerm } from "@/lib/domain/context";
import { writeAudit } from "@/lib/domain/audit";
import { AppError } from "@/lib/errors";

const rowSchema = z.object({
  department: z.string().min(1),
  courseCode: z.string().min(2),
  courseTitle: z.string().min(2),
  credits: z.number().int().min(1).max(4),
  section: z.number().int().min(1).max(99),
  facultyName: z.string().optional().default(""),
  facultyCode: z.string().min(1),
  room: z.string().min(1),
  capacity: z.number().int().min(1).max(200),
  day1: z.string(),
  time1: z.string(),
  day2: z.string().optional(),
  time2: z.string().optional(),
});

const importSchema = z.object({ rows: z.array(rowSchema).min(1) });

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export const POST = handle(async (req: NextRequest) => {
  const { user } = await requireRole("ADMIN");
  const term = await getActiveTerm();
  if (!term) throw new AppError("NOT_FOUND", 404, "No active term to import into.");

  const { rows } = importSchema.parse(await req.json());

  const departments = await prisma.department.findMany();
  const deptByCode = new Map(departments.map((d) => [d.code.toUpperCase(), d]));

  let imported = 0;
  const errors: { row: number; error: string }[] = [];

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const dept = deptByCode.get(r.department.toUpperCase());
      if (!dept) {
        errors.push({ row: i + 1, error: `Unknown department ${r.department}` });
        continue;
      }
      if (!DAYS.includes(r.day1) || !["08:30-10:00", "10:00-11:30", "11:30-13:00", "13:00-14:30", "14:30-16:00"].includes(r.time1)) {
        errors.push({ row: i + 1, error: "Invalid day1/time1" });
        continue;
      }

      // Upsert course
      const course = await tx.course.upsert({
        where: { code: r.courseCode.toUpperCase() },
        update: { title: r.courseTitle, departmentId: dept.id, credits: r.credits },
        create: {
          code: r.courseCode.toUpperCase(),
          title: r.courseTitle,
          departmentId: dept.id,
          credits: r.credits,
        },
      });

      // Skip if section already exists
      const existing = await tx.section.findFirst({
        where: { courseId: course.id, termId: term.id, sectionNumber: r.section },
      });
      if (existing) {
        errors.push({ row: i + 1, error: "Section already exists" });
        continue;
      }

      const slots = [{ day: r.day1 as "SUN"|"MON"|"TUE"|"WED"|"THU"|"FRI"|"SAT", slot: r.time1 }];
      if (r.day2 && r.time2) slots.push({ day: r.day2 as "SUN"|"MON"|"TUE"|"WED"|"THU"|"FRI"|"SAT", slot: r.time2 });

      await tx.section.create({
        data: {
          courseId: course.id,
          termId: term.id,
          sectionNumber: r.section,
          facultyCode: r.facultyCode.toUpperCase(),
          facultyName: r.facultyName || null,
          room: r.room.toUpperCase(),
          totalSeats: r.capacity,
          seatsLeft: r.capacity,
          slots: { create: slots },
        },
      });
      imported++;
    }
  });

  await writeAudit({
    actorId: user.id,
    action: "SECTIONS_IMPORTED",
    targetType: "SECTION",
    targetId: term.id,
    targetLabel: `${imported} sections imported into ${term.name}`,
    details: [{ summary: `${imported} imported, ${errors.length} skipped` }],
  });

  return NextResponse.json({ imported, skipped: errors.length, errors });
});
