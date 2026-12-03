import { prisma } from "@/lib/prisma";

export type Slot = { day: string; slot: string };

// Pure clash check between two sets of slots.
export function slotsClash(a: Slot[], b: Slot[]): boolean {
  return a.some((x) => b.some((y) => x.day === y.day && x.slot === y.slot));
}

/**
 * Check whether swapping into `gettingSectionId` clashes with the student's
 * other enrollments in the term. The held (giving) section is excluded since
 * it is being swapped away.
 */
export async function checkClashForSwap({
  userId,
  termId,
  givingSectionId,
  gettingSectionId,
}: {
  userId: string;
  termId: string;
  givingSectionId: string;
  gettingSectionId: string;
}): Promise<{ hasClash: boolean; explanation?: string }> {
  const getting = await prisma.section.findUnique({
    where: { id: gettingSectionId },
    include: { slots: true, course: true },
  });
  if (!getting) return { hasClash: false };

  const enrollments = await prisma.enrollment.findMany({
    where: {
      userId,
      termId,
      sectionId: { not: givingSectionId },
    },
    include: { section: { include: { slots: true, course: true } } },
  });

  for (const enr of enrollments) {
    if (enr.section.courseId === getting.courseId) continue;
    const clash = slotsClash(
      getting.slots,
      enr.section.slots
    );
    if (clash) {
      return {
        hasClash: true,
        explanation: `Clashes with ${enr.section.course.code} Sec ${enr.section.sectionNumber}`,
      };
    }
  }
  return { hasClash: false };
}

/**
 * Check whether a proposed target section for a new request clashes with the
 * student's other enrollments (excluding the held section's course).
 */
export async function checkTargetClash({
  userId,
  termId,
  heldSectionId,
  targetSectionId,
}: {
  userId: string;
  termId: string;
  heldSectionId: string;
  targetSectionId: string;
}): Promise<{ hasClash: boolean; explanation?: string }> {
  return checkClashForSwap({
    userId,
    termId,
    givingSectionId: heldSectionId,
    gettingSectionId: targetSectionId,
  });
}

/**
 * Find 2-way and 3-way cycles among OPEN requests in a term.
 * Returns candidate chains as arrays of request ids forming a closed cycle.
 */
export async function findCycles(termId: string, maxChainLength = 3) {
  const requests = await prisma.swapRequest.findMany({
    where: { termId, status: "OPEN" },
    include: {
      wantedTargets: { include: { section: true } },
      heldSection: true,
    },
  });

  const byId = new Map(requests.map((r) => [r.id, r]));
  const cycles: { type: "TWO_WAY" | "THREE_WAY"; requestIds: string[] }[] = [];

  // Map: wantedSectionId -> requests that hold that section (i.e. can satisfy)
  const holdersOf = new Map<string, typeof requests>();
  for (const r of requests) {
    const list = holdersOf.get(r.heldSectionId) ?? [];
    list.push(r);
    holdersOf.set(r.heldSectionId, list);
  }

  const seen = new Set<string>();
  const key = (ids: string[]) => [...ids].sort().join("|");

  for (const a of requests) {
    // 2-way: A wants a section held by B, and B wants a section held by A
    for (const tA of a.wantedTargets) {
      const bCandidates = holdersOf.get(tA.sectionId) ?? [];
      for (const b of bCandidates) {
        if (b.id === a.id) continue;
        const bWantsA = b.wantedTargets.some((t) => t.sectionId === a.heldSectionId);
        if (bWantsA) {
          const k = key([a.id, b.id]);
          if (!seen.has(k)) {
            seen.add(k);
            cycles.push({ type: "TWO_WAY", requestIds: [a.id, b.id] });
          }
        }
      }
    }

    if (maxChainLength < 3) continue;

    // 3-way: A wants B's section, B wants C's section, C wants A's section
    for (const tA of a.wantedTargets) {
      const bCandidates = holdersOf.get(tA.sectionId) ?? [];
      for (const b of bCandidates) {
        if (b.id === a.id) continue;
        for (const tB of b.wantedTargets) {
          if (tB.sectionId === a.heldSectionId) continue; // that's a 2-way
          const cCandidates = holdersOf.get(tB.sectionId) ?? [];
          for (const c of cCandidates) {
            if (c.id === a.id || c.id === b.id) continue;
            const cWantsA = c.wantedTargets.some((t) => t.sectionId === a.heldSectionId);
            if (cWantsA) {
              const k = key([a.id, b.id, c.id]);
              if (!seen.has(k)) {
                seen.add(k);
                cycles.push({ type: "THREE_WAY", requestIds: [a.id, b.id, c.id] });
              }
            }
          }
        }
      }
    }
  }

  return cycles.map((cy) => ({ ...cy, requests: cy.requestIds.map((id) => byId.get(id)!) }));
}

/**
 * Create a SwapChain + participants from a detected cycle, and mark the
 * requests AWAITING_CONFIRMATION. Runs in a transaction.
 */
export async function materializeCycle(
  cycle: { type: "TWO_WAY" | "THREE_WAY"; requests: Array<any> }, // eslint-disable-line @typescript-eslint/no-explicit-any
  confirmationHours: number
) {
  const requests = cycle.requests;
  const courseId = requests[0].heldSection.courseId;
  const termId = requests[0].termId;
  const expiresAt = new Date(Date.now() + confirmationHours * 3600 * 1000);

  return prisma.$transaction(async (tx) => {
    const chain = await tx.swapChain.create({
      data: {
        termId,
        courseId,
        type: cycle.type,
        status: "AWAITING_CONFIRMATION",
        expiresAt,
      },
    });

    for (const r of requests) {
      // The section this request wants that belongs to the next holder in cycle
      const targeted = r.wantedTargets.find((t: { sectionId: string }) =>
        requests.some((other) => other.heldSectionId === t.sectionId)
      );
      const getting = targeted?.section ?? r.wantedTargets[0]?.section;

      await tx.swapParticipant.create({
        data: {
          swapChainId: chain.id,
          userId: r.userId,
          requestId: r.id,
          givingSectionId: r.heldSectionId,
          gettingSectionId: getting?.id ?? null,
          givingLabel: `${r.heldSection.course?.code ?? ""} Sec ${r.heldSection.sectionNumber}`,
          gettingLabel: getting ? `${getting.course?.code ?? ""} Sec ${getting.sectionNumber}` : "",
          status: "WAITING",
        },
      });

      await tx.swapRequest.update({
        where: { id: r.id },
        data: { status: "AWAITING_CONFIRMATION", matchedSwapId: chain.id },
      });
      await tx.swapRequestEvent.create({
        data: {
          requestId: r.id,
          event: `${cycle.type === "THREE_WAY" ? "3-Way" : "2-Way"} cycle matched. Confirmation window opened.`,
        },
      });
      await tx.notification.create({
        data: {
          userId: r.userId,
          type: "CONFIRMATION_NEEDED",
          title: `Confirm your ${r.heldSection.course?.code ?? ""} swap`,
          description: `A clash-free ${cycle.type === "THREE_WAY" ? "3-way" : "2-way"} cycle was found. Confirm before it expires.`,
          link: `/swaps/${chain.id}`,
        },
      });
    }
    return chain;
  });
}
