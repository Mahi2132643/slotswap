import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { getActiveTerm } from "@/lib/domain/context";

export const GET = handle(async () => {
  await requireUser();
  const term = await getActiveTerm();
  if (!term) {
    return NextResponse.json({ term: null });
  }
  return NextResponse.json({
    term: {
      id: term.id,
      name: term.name,
      status: term.status,
      startDate: term.startDate.toISOString(),
      endDate: term.endDate.toISOString(),
      swapWindowOpen: term.swapWindowOpen,
      swapWindowOpensAt: term.swapWindowOpensAt.toISOString(),
      swapWindowClosesAt: term.swapWindowClosesAt.toISOString(),
    },
  });
});
