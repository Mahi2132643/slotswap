import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { requireUser } from "@/lib/auth/guards";
import { formatMeUser } from "@/lib/auth/user-format";

export const GET = handle(async () => {
  const { user } = await requireUser();
  return NextResponse.json(formatMeUser(user));
});
