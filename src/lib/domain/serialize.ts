/* eslint-disable @typescript-eslint/no-explicit-any */
import type {
  Section as DomainSection,
  Enrollment as DomainEnrollment,
  SwapChain as DomainSwapChain,
  SwapRequest as DomainSwapRequest,
  StudentNotification,
  UserSession,
} from "@/types/domain";
import type {
  AdminUser,
  Department as AdminDepartment,
  AdminCourse,
  Term as AdminTerm,
  AuditEntry,
  SystemSettingsState,
} from "@/types/admin";

type SectionWithCourse = {
  id: string;
  sectionNumber: number;
  facultyCode: string;
  facultyName: string | null;
  room: string;
  totalSeats: number;
  seatsLeft: number;
  course: { code: string; title: string; credits: number; color: string };
  slots: { day: string; slot: string }[];
};

export function sectionToDomain(s: SectionWithCourse, facultyName?: string): DomainSection {
  return {
    id: s.id,
    courseCode: s.course.code,
    courseTitle: s.course.title,
    sectionNumber: s.sectionNumber,
    faculty: facultyName ?? s.facultyName ?? s.facultyCode,
    room: s.room,
    credits: s.course.credits,
    totalSeats: s.totalSeats,
    seatsLeft: s.seatsLeft,
    schedule: s.slots.map((sl) => ({ day: sl.day as any, slot: sl.slot as any })),
  };
}

export function enrollmentToDomain(e: any): DomainEnrollment {
  return {
    id: e.id,
    section: sectionToDomain(e.section),
    enrolledAt: e.enrolledAt.toISOString(),
  };
}

export function swapChainToDomain(c: any, viewerId: string): DomainSwapChain {
  return {
    id: c.id,
    type: c.type,
    status: c.status,
    courseCode: c.course?.code ?? "",
    createdAt: c.createdAt.toISOString(),
    expiresAt: c.expiresAt.toISOString(),
    declinedByName: c.declinedByUser?.profile?.name ?? undefined,
    participants: (c.participants ?? []).map((p: any) => {
      const isYou = p.userId === viewerId;
      const status: "CONFIRMED" | "WAITING" | "DECLINED" =
        p.status === "CONFIRMED" ? "CONFIRMED" : p.status === "DECLINED" ? "DECLINED" : "WAITING";
      const contactVisibility = p.user?.profile?.contactVisibility ?? "HIDDEN";
      const revealPhone = c.status === "COMPLETED" && contactVisibility === "AFTER_CONFIRMATION";
      return {
        id: p.id,
        name: p.user?.profile?.name ?? "Student",
        department: p.user?.profile?.department?.code ?? "",
        reliability: p.user?.profile?.reliabilityScore ?? 100,
        isYou,
        status,
        givingSection: p.givingSection ? sectionToDomain(p.givingSection) : minimalSection(p.givingLabel, p.givingSectionId),
        gettingSection: p.gettingSection ? sectionToDomain(p.gettingSection) : minimalSection(p.gettingLabel, p.gettingSectionId),
        phone: isYou ? p.user?.profile?.phone ?? undefined : revealPhone ? p.user?.profile?.phone ?? undefined : undefined,
        contactVisibility,
      };
    }),
  };
}

function minimalSection(label: string, id: string | null): DomainSection {
  const m = /([A-Z]+\d+)\s*Sec\s*(\d+)/.exec(label || "");
  return {
    id: id ?? label,
    courseCode: m?.[1] ?? label,
    courseTitle: label,
    sectionNumber: m ? parseInt(m[2], 10) : 0,
    faculty: "",
    room: "",
    credits: 0,
    totalSeats: 0,
    seatsLeft: 0,
    schedule: [],
  };
}

export function requestToDomain(r: any): DomainSwapRequest {
  return {
    id: r.id,
    heldSection: sectionToDomain(r.heldSection),
    wantedSections: (r.wantedTargets ?? []).map((t: any) => sectionToDomain(t.section)),
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    preferredDays: (r.preferredDays ?? []) as any,
    preferredTimeRange: r.preferredTimeRange,
    allowMultiWaySwaps: r.allowMultiWaySwaps,
    matchedSwapId: r.matchedSwapId ?? undefined,
    timeline: (r.events ?? []).map((e: any) => ({ event: e.event, timestamp: e.createdAt.toISOString() })),
  };
}

export function notificationToDomain(n: any): StudentNotification {
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    description: n.description,
    link: n.link,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  };
}

export function sessionToDomain(s: any, currentSessionId: string): UserSession {
  return {
    id: s.id,
    device: s.device ?? "Unknown device",
    ip: s.ip ?? "Unknown IP",
    isCurrent: s.id === currentSessionId,
    createdAt: s.createdAt.toISOString(),
    lastActiveAt: s.lastActiveAt.toISOString(),
  };
}

// ------------------- Admin serializers -------------------

export function userToAdminUser(u: any): AdminUser {
  return {
    id: u.id,
    name: u.profile?.name ?? "",
    email: u.email,
    isEmailVerified: !!u.emailVerifiedAt,
    studentId: u.profile?.studentId,
    departmentCode: u.profile?.department?.code ?? "",
    batch: u.profile?.batch ?? "",
    role: u.role,
    status: u.status,
    suspendedReason: u.suspendedReason ?? undefined,
    phone: u.profile?.phone ?? "",
    contactVisibility: u.profile?.contactVisibility ?? "HIDDEN",
    reliability: u.profile?.reliabilityScore ?? 100,
    swapsCompleted: u.profile?.totalSwapsCompleted ?? 0,
    swapsCancelled: u.profile?.totalSwapsCancelled ?? 0,
    preferredDays: (u.profile?.preferredDays ?? []) as any,
    preferredTimeRange: u.profile?.preferredTimeRange ?? "ANY",
    allowMultiWaySwaps: u.profile?.allowMultiWaySwaps ?? true,
    notifyByEmail: u.profile?.notifyByEmail ?? true,
    notifyInApp: u.profile?.notifyInApp ?? true,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : "",
    sessions: (u.sessions ?? []).map((s: any) => ({
      id: s.id,
      device: s.device ?? "Unknown device",
      ip: s.ip ?? "Unknown IP",
      isCurrent: false,
      createdAt: s.createdAt.toISOString(),
      lastActiveAt: s.lastActiveAt.toISOString(),
    })),
  };
}

export function departmentToAdmin(d: any): AdminDepartment {
  return {
    id: d.id,
    code: d.code,
    name: d.name,
    courseCount: d._count?.courses ?? 0,
    studentCount: d._count?.profiles ?? 0,
  };
}

export function courseToAdmin(c: any): AdminCourse {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    departmentCode: c.department?.code ?? "",
    credits: c.credits,
    color: c.color as any,
    sectionsCount: c._count?.sections ?? 0,
    openRequestsCount: c._count?.sections ?? 0,
  };
}

export function termToAdmin(t: any): AdminTerm {
  return {
    id: t.id,
    name: t.name,
    status: t.status,
    startDate: t.startDate.toISOString().slice(0, 10),
    endDate: t.endDate.toISOString().slice(0, 10),
    swapWindowOpen: t.swapWindowOpen,
    swapWindowOpensAt: t.swapWindowOpensAt.toISOString(),
    swapWindowClosesAt: t.swapWindowClosesAt.toISOString(),
  };
}

export function auditToAdmin(a: any): AuditEntry {
  return {
    id: a.id,
    timestamp: a.createdAt.toISOString(),
    actorName: a.actorName,
    actorRole: a.actorRole,
    action: a.action,
    targetType: a.targetType,
    targetId: a.targetId ?? undefined,
    targetLabel: a.targetLabel,
    details: (a.details ?? []) as any,
  };
}

export function settingsToAdmin(s: any): SystemSettingsState {
  return {
    confirmationTimeLimitHours: s.confirmationTimeLimitHours,
    maxChainLength: s.maxChainLength === 2 ? 2 : 3,
    allowMultiWaySwapsGlobally: s.allowMultiWaySwapsGlobally,
    maxOpenRequestsPerStudent: s.maxOpenRequestsPerStudent,
    pointsLostOnCancelAfterConfirm: s.pointsLostOnCancelAfterConfirm,
    pointsLostOnDecline: s.pointsLostOnDecline,
    minScoreForMatching: s.minScoreForMatching,
    allowedEmailDomains: s.allowedEmailDomains,
    requireVerifiedEmail: s.requireVerifiedEmail,
    sessionLengthDays: s.sessionLengthDays,
    reminderHoursBeforeExpiry: s.reminderHoursBeforeExpiry,
  };
}
