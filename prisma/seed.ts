import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { env } from "../src/lib/env";
import type { Prisma } from "../src/generated/prisma/client";

// ---------------------------------------------------------------------------
// Seed data — mirrors the former mock stores so the dynamic UI has real data.
// Idempotent: safe to re-run (upserts by stable ids / unique keys).
// All seeded accounts share the same password (env.ADMIN_PASSWORD).
// ---------------------------------------------------------------------------

const SEED_PASSWORD = env.ADMIN_PASSWORD || "AdminPassword123";

const DEPARTMENTS = [
  { id: "dept-cse", code: "CSE", name: "Computer Science & Engineering" },
  { id: "dept-eee", code: "EEE", name: "Electrical & Electronic Engineering" },
  { id: "dept-bba", code: "BBA", name: "Bachelor of Business Administration" },
  { id: "dept-eng", code: "ENG", name: "English & Modern Languages" },
  { id: "dept-mat", code: "MAT", name: "Mathematics & Physics" },
  { id: "dept-phy", code: "PHY", name: "Physical Sciences" },
];

const DEPT_ID: Record<string, string> = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.code, d.id])
);

const COURSES: {
  id: string;
  code: string;
  title: string;
  dept: string;
  credits: number;
  color: string;
}[] = [
  { id: "c-cse327", code: "CSE327", title: "Software Engineering", dept: "CSE", credits: 3, color: "marker-blue" },
  { id: "c-cse311", code: "CSE311", title: "Database Systems", dept: "CSE", credits: 3, color: "marker-yellow" },
  { id: "c-cse215", code: "CSE215", title: "Programming Language II (Java)", dept: "CSE", credits: 3, color: "marker-mint" },
  { id: "c-cse225", code: "CSE225", title: "Data Structures & Algorithms", dept: "CSE", credits: 3, color: "marker-peach" },
  { id: "c-cse231", code: "CSE231", title: "Digital Logic Design", dept: "CSE", credits: 3, color: "marker-lilac" },
  { id: "c-cse331", code: "CSE331", title: "Microprocessors & Interfacing", dept: "CSE", credits: 3, color: "marker-blue" },
  { id: "c-cse332", code: "CSE332", title: "Computer Organization & Arch", dept: "CSE", credits: 3, color: "marker-pink" },
  { id: "c-cse373", code: "CSE373", title: "Design & Analysis of Algorithms", dept: "CSE", credits: 3, color: "marker-mint" },
  { id: "c-cse425", code: "CSE425", title: "Concepts of Programming Languages", dept: "CSE", credits: 3, color: "marker-yellow" },
  { id: "c-cse465", code: "CSE465", title: "Artificial Intelligence", dept: "CSE", credits: 3, color: "marker-blue" },
  { id: "c-cse470", code: "CSE470", title: "Compiler Construction", dept: "CSE", credits: 3, color: "marker-peach" },
  { id: "c-cse499", code: "CSE499", title: "Senior Design Project", dept: "CSE", credits: 3, color: "marker-lilac" },
  { id: "c-eee141", code: "EEE141", title: "Electrical Circuits I", dept: "EEE", credits: 3, color: "marker-pink" },
  { id: "c-eee154", code: "EEE154", title: "Engineering Electromagnetics", dept: "EEE", credits: 3, color: "marker-yellow" },
  { id: "c-eee241", code: "EEE241", title: "Electrical Circuits II", dept: "EEE", credits: 3, color: "marker-blue" },
  { id: "c-eee311", code: "EEE311", title: "Electronic Devices & Circuits", dept: "EEE", credits: 3, color: "marker-mint" },
  { id: "c-eee342", code: "EEE342", title: "Signals and Systems", dept: "EEE", credits: 3, color: "marker-peach" },
  { id: "c-act201", code: "ACT201", title: "Financial Accounting", dept: "BBA", credits: 3, color: "marker-yellow" },
  { id: "c-bus101", code: "BUS101", title: "Introduction to Business", dept: "BBA", credits: 3, color: "marker-blue" },
  { id: "c-fin254", code: "FIN254", title: "Managerial Finance", dept: "BBA", credits: 3, color: "marker-mint" },
  { id: "c-mkt202", code: "MKT202", title: "Principles of Marketing", dept: "BBA", credits: 3, color: "marker-pink" },
  { id: "c-mgt314", code: "MGT314", title: "Organizational Behavior", dept: "BBA", credits: 3, color: "marker-lilac" },
  { id: "c-eng102", code: "ENG102", title: "Advanced Reading & Writing", dept: "ENG", credits: 3, color: "marker-blue" },
  { id: "c-eng201", code: "ENG201", title: "Technical Writing", dept: "ENG", credits: 3, color: "marker-mint" },
  { id: "c-mat116", code: "MAT116", title: "Pre-calculus", dept: "MAT", credits: 3, color: "marker-peach" },
  { id: "c-mat120", code: "MAT120", title: "Calculus I", dept: "MAT", credits: 3, color: "marker-yellow" },
  { id: "c-mat216", code: "MAT216", title: "Linear Algebra & Complex Variables", dept: "MAT", credits: 3, color: "marker-pink" },
  { id: "c-phy107", code: "PHY107", title: "Physics I (Mechanics)", dept: "PHY", credits: 3, color: "marker-blue" },
  { id: "c-phy112", code: "PHY112", title: "Physics II (Electricity & Magnetism)", dept: "PHY", credits: 3, color: "marker-lilac" },
];

type Slot = { day: "SUN" | "MON" | "TUE" | "WED" | "THU"; slot: string };

const SECTIONS: {
  id: string;
  courseId: string;
  sectionNumber: number;
  facultyCode: string;
  facultyName: string;
  room: string;
  totalSeats: number;
  seatsLeft: number;
  slots: Slot[];
}[] = [
  { id: "sec-cse327-1", courseId: "c-cse327", sectionNumber: 1, facultyCode: "MRK", facultyName: "Mohammad Rashed", room: "SAC401", totalSeats: 35, seatsLeft: 0, slots: [{ day: "SUN", slot: "08:30-10:00" }, { day: "TUE", slot: "08:30-10:00" }] },
  { id: "sec-cse327-2", courseId: "c-cse327", sectionNumber: 2, facultyCode: "NAH", facultyName: "Nusrat A. Haque", room: "SAC403", totalSeats: 35, seatsLeft: 2, slots: [{ day: "MON", slot: "10:00-11:30" }, { day: "WED", slot: "10:00-11:30" }] },
  { id: "sec-cse327-3", courseId: "c-cse327", sectionNumber: 3, facultyCode: "NAH", facultyName: "Nusrat A. Haque", room: "SAC404", totalSeats: 35, seatsLeft: 1, slots: [{ day: "MON", slot: "11:30-13:00" }, { day: "WED", slot: "11:30-13:00" }] },
  { id: "sec-cse327-4", courseId: "c-cse327", sectionNumber: 4, facultyCode: "SZK", facultyName: "S. K. Zaman", room: "SAC408", totalSeats: 35, seatsLeft: 0, slots: [{ day: "SUN", slot: "13:00-14:30" }, { day: "TUE", slot: "13:00-14:30" }] },
  { id: "sec-cse327-5", courseId: "c-cse327", sectionNumber: 5, facultyCode: "MRK", facultyName: "Mohammad Rashed", room: "SAC410", totalSeats: 35, seatsLeft: 0, slots: [{ day: "SUN", slot: "10:00-11:30" }, { day: "TUE", slot: "10:00-11:30" }] },
  { id: "sec-cse327-6", courseId: "c-cse327", sectionNumber: 6, facultyCode: "SZK", facultyName: "S. K. Zaman", room: "SAC412", totalSeats: 35, seatsLeft: 4, slots: [{ day: "MON", slot: "14:30-16:00" }, { day: "WED", slot: "14:30-16:00" }] },
  { id: "sec-cse311-1", courseId: "c-cse311", sectionNumber: 1, facultyCode: "AKM", facultyName: "A. K. M. Rahman", room: "LIB602", totalSeats: 35, seatsLeft: 0, slots: [{ day: "SUN", slot: "08:30-10:00" }, { day: "TUE", slot: "08:30-10:00" }] },
  { id: "sec-cse311-2", courseId: "c-cse311", sectionNumber: 2, facultyCode: "SBD", facultyName: "Syeda B. Diba", room: "LIB604", totalSeats: 35, seatsLeft: 0, slots: [{ day: "SUN", slot: "11:30-13:00" }, { day: "TUE", slot: "11:30-13:00" }] },
  { id: "sec-cse311-3", courseId: "c-cse311", sectionNumber: 3, facultyCode: "SBD", facultyName: "Syeda B. Diba", room: "LIB605", totalSeats: 35, seatsLeft: 3, slots: [{ day: "MON", slot: "13:00-14:30" }, { day: "WED", slot: "13:00-14:30" }] },
  { id: "sec-mat216-1", courseId: "c-mat216", sectionNumber: 1, facultyCode: "MAH", facultyName: "Mahmud A. Haque", room: "NAC501", totalSeats: 40, seatsLeft: 0, slots: [{ day: "SUN", slot: "10:00-11:30" }, { day: "TUE", slot: "10:00-11:30" }] },
  { id: "sec-mat216-2", courseId: "c-mat216", sectionNumber: 2, facultyCode: "MAH", facultyName: "Mahmud A. Haque", room: "NAC502", totalSeats: 40, seatsLeft: 2, slots: [{ day: "MON", slot: "08:30-10:00" }, { day: "WED", slot: "08:30-10:00" }] },
  { id: "sec-mat216-3", courseId: "c-mat216", sectionNumber: 3, facultyCode: "FZH", facultyName: "Farzana Haque", room: "NAC503", totalSeats: 40, seatsLeft: 0, slots: [{ day: "MON", slot: "08:30-10:00" }, { day: "WED", slot: "08:30-10:00" }] },
  { id: "sec-eng201-1", courseId: "c-eng201", sectionNumber: 1, facultyCode: "SHM", facultyName: "Shaila Mahmud", room: "NAC308", totalSeats: 30, seatsLeft: 0, slots: [{ day: "MON", slot: "11:30-13:00" }, { day: "WED", slot: "11:30-13:00" }] },
  { id: "sec-eng201-2", courseId: "c-eng201", sectionNumber: 2, facultyCode: "SHM", facultyName: "Shaila Mahmud", room: "NAC309", totalSeats: 30, seatsLeft: 5, slots: [{ day: "SUN", slot: "14:30-16:00" }, { day: "TUE", slot: "14:30-16:00" }] },
  { id: "sec-phy112-1", courseId: "c-phy112", sectionNumber: 1, facultyCode: "KZM", facultyName: "Kazi Mozammel", room: "SAC201", totalSeats: 35, seatsLeft: 2, slots: [{ day: "SUN", slot: "14:30-16:00" }, { day: "TUE", slot: "14:30-16:00" }] },
  { id: "sec-phy112-4", courseId: "c-phy112", sectionNumber: 4, facultyCode: "KZM", facultyName: "Kazi Mozammel", room: "SAC202", totalSeats: 35, seatsLeft: 0, slots: [{ day: "THU", slot: "10:00-11:30" }, { day: "THU", slot: "11:30-13:00" }] },
];

type SeedUser = {
  id: string;
  email: string;
  role: "ADMIN" | "STUDENT";
  status: "ACTIVE" | "SUSPENDED";
  verified: boolean;
  name: string;
  studentId: string;
  dept: string;
  batch: string;
  phone: string;
  contactVisibility: "HIDDEN" | "AFTER_CONFIRMATION";
  preferredDays: string[];
  preferredTimeRange: "MORNING" | "AFTERNOON" | "EVENING" | "ANY";
  allowMultiWaySwaps: boolean;
  notifyByEmail: boolean;
  notifyInApp: boolean;
  reliability: number;
  completed: number;
  cancelled: number;
  suspendedReason?: string;
  lastLoginAt: Date;
};

const USERS: SeedUser[] = [
  { id: "admin-nusrat", email: "nusrat.jahan@northsouth.edu", role: "ADMIN", status: "ACTIVE", verified: true, name: "Nusrat Jahan", studentId: "ADMIN-0001", dept: "CSE", batch: "Staff", phone: "+8801811223344", contactVisibility: "HIDDEN", preferredDays: ["SUN", "MON", "TUE", "WED", "THU"], preferredTimeRange: "ANY", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 0, cancelled: 0, lastLoginAt: new Date() },
  { id: "admin-kazi", email: "shafiq.kazi@northsouth.edu", role: "ADMIN", status: "ACTIVE", verified: true, name: "Dr. Kazi Shafiq", studentId: "ADMIN-0002", dept: "CSE", batch: "Faculty", phone: "+8801711002233", contactVisibility: "HIDDEN", preferredDays: ["SUN", "TUE"], preferredTimeRange: "ANY", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 0, cancelled: 0, lastLoginAt: new Date("2026-11-06T14:30:00.000Z") },
  { id: "admin-sabrina", email: "sabrina.anwar@northsouth.edu", role: "ADMIN", status: "ACTIVE", verified: true, name: "Sabrina Anwar", studentId: "ADMIN-0003", dept: "BBA", batch: "Staff", phone: "+8801919887766", contactVisibility: "HIDDEN", preferredDays: ["SUN", "MON", "WED"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 98, completed: 0, cancelled: 0, lastLoginAt: new Date("2026-11-05T11:20:00.000Z") },
  { id: "user-tanvir", email: "tanvir.hasan@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Tanvir Hasan", studentId: "2024-1-60-123", dept: "CSE", batch: "Fall 2024", phone: "+8801712345678", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE", "THU"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 92, completed: 4, cancelled: 1, lastLoginAt: new Date() },
  { id: "user-maya", email: "maya.rahman@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Maya Rahman", studentId: "2023-3-60-045", dept: "CSE", batch: "Fall 2023", phone: "+8801819234567", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["MON", "WED"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 96, completed: 6, cancelled: 0, lastLoginAt: new Date("2026-11-06T19:00:00.000Z") },
  { id: "user-arif", email: "arif.hossain@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Arif Hossain", studentId: "2024-2-60-089", dept: "EEE", batch: "Summer 2024", phone: "+8801912887766", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE"], preferredTimeRange: "AFTERNOON", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 88, completed: 3, cancelled: 1, lastLoginAt: new Date("2026-11-06T18:10:00.000Z") },
  { id: "user-sadia", email: "sadia.chowdhury@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Sadia Chowdhury", studentId: "2023-2-60-210", dept: "CSE", batch: "Summer 2023", phone: "+8801733445566", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["MON", "WED"], preferredTimeRange: "AFTERNOON", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 94, completed: 2, cancelled: 0, lastLoginAt: new Date("2026-11-05T09:00:00.000Z") },
  { id: "user-rakib", email: "rakibul.islam@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Rakibul Islam", studentId: "2023-1-60-155", dept: "MAT", batch: "Spring 2023", phone: "+8801611223344", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["MON", "WED"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 5, cancelled: 0, lastLoginAt: new Date("2026-11-04T12:00:00.000Z") },
  { id: "user-fariha", email: "fariha.zahan@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Fariha Zahan", studentId: "2024-1-60-233", dept: "CSE", batch: "Fall 2024", phone: "+8801555123456", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 90, completed: 3, cancelled: 1, lastLoginAt: new Date("2026-11-03T15:00:00.000Z") },
  { id: "user-sakib", email: "sakib.mahmud@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Sakib Mahmud", studentId: "2024-2-60-311", dept: "EEE", batch: "Summer 2024", phone: "+8801722334455", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE"], preferredTimeRange: "AFTERNOON", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 85, completed: 1, cancelled: 1, lastLoginAt: new Date("2026-11-02T10:00:00.000Z") },
  { id: "user-farhan", email: "farhan.ahmed@northsouth.edu", role: "STUDENT", status: "SUSPENDED", verified: true, name: "Farhan Ahmed", studentId: "2022-2-60-190", dept: "ENG", batch: "Summer 2022", phone: "+8801755112233", contactVisibility: "HIDDEN", preferredDays: ["SUN", "TUE"], preferredTimeRange: "ANY", allowMultiWaySwaps: false, notifyByEmail: true, notifyInApp: false, reliability: 45, completed: 1, cancelled: 4, suspendedReason: "Repeated cancel after confirm: caused 2 multi-way cycle breakdowns", lastLoginAt: new Date("2026-10-25T11:00:00.000Z") },
  { id: "user-rashed", email: "rashedul.karim@northsouth.edu", role: "STUDENT", status: "SUSPENDED", verified: true, name: "Rashedul Karim", studentId: "2023-1-60-701", dept: "BBA", batch: "Spring 2023", phone: "+8801822334455", contactVisibility: "HIDDEN", preferredDays: ["MON", "WED"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: false, notifyInApp: true, reliability: 52, completed: 2, cancelled: 3, suspendedReason: "Unresponsive during active confirmation window resulting in timeout", lastLoginAt: new Date("2026-10-18T16:20:00.000Z") },
  { id: "user-nafisa", email: "nafisa.kamal@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: false, name: "Nafisa Kamal", studentId: "2025-1-60-312", dept: "CSE", batch: "Spring 2025", phone: "+8801999888777", contactVisibility: "HIDDEN", preferredDays: ["SUN", "TUE"], preferredTimeRange: "ANY", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 0, cancelled: 0, lastLoginAt: new Date(Date.now() - 8 * 86400000) },
  { id: "user-sajid", email: "sajid.imtiaz@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: false, name: "Sajid Imtiaz", studentId: "2025-1-60-405", dept: "EEE", batch: "Spring 2025", phone: "+8801733441122", contactVisibility: "HIDDEN", preferredDays: ["MON", "WED"], preferredTimeRange: "ANY", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 0, cancelled: 0, lastLoginAt: new Date(Date.now() - 9 * 86400000) },
  { id: "user-tanjim", email: "tanjim.ahmed@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Tanjim Ahmed", studentId: "2024-1-60-501", dept: "CSE", batch: "Fall 2024", phone: "+8801711556677", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 95, completed: 3, cancelled: 0, lastLoginAt: new Date("2026-11-06T12:00:00.000Z") },
  { id: "user-lamia", email: "lamia.islam@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Lamia Islam", studentId: "2023-3-60-502", dept: "BBA", batch: "Fall 2023", phone: "+8801811556688", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["MON", "WED"], preferredTimeRange: "AFTERNOON", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 98, completed: 4, cancelled: 0, lastLoginAt: new Date("2026-11-05T14:00:00.000Z") },
  { id: "user-zayed", email: "zayed.khan@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Zayed Khan", studentId: "2024-2-60-503", dept: "EEE", batch: "Summer 2024", phone: "+8801911556699", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE", "THU"], preferredTimeRange: "ANY", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 91, completed: 2, cancelled: 1, lastLoginAt: new Date("2026-11-04T16:30:00.000Z") },
  { id: "user-meher", email: "meher.afroz@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Meher Afroz", studentId: "2023-2-60-504", dept: "ENG", batch: "Summer 2023", phone: "+8801611556600", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["MON", "WED"], preferredTimeRange: "MORNING", allowMultiWaySwaps: true, notifyByEmail: true, notifyInApp: true, reliability: 100, completed: 5, cancelled: 0, lastLoginAt: new Date("2026-11-03T10:15:00.000Z") },
  { id: "user-rafi", email: "rafi.chowdhury@northsouth.edu", role: "STUDENT", status: "ACTIVE", verified: true, name: "Rafi Chowdhury", studentId: "2024-1-60-505", dept: "MAT", batch: "Fall 2024", phone: "+8801511556611", contactVisibility: "AFTER_CONFIRMATION", preferredDays: ["SUN", "TUE"], preferredTimeRange: "AFTERNOON", allowMultiWaySwaps: false, notifyByEmail: true, notifyInApp: true, reliability: 87, completed: 1, cancelled: 1, lastLoginAt: new Date("2026-11-02T09:45:00.000Z") },
];

const ENROLLMENTS: { userId: string; sectionId: string }[] = [
  { userId: "user-tanvir", sectionId: "sec-cse327-5" },
  { userId: "user-tanvir", sectionId: "sec-cse311-2" },
  { userId: "user-tanvir", sectionId: "sec-mat216-3" },
  { userId: "user-tanvir", sectionId: "sec-eng201-1" },
  { userId: "user-tanvir", sectionId: "sec-phy112-4" },
  { userId: "user-maya", sectionId: "sec-cse327-2" },
  { userId: "user-arif", sectionId: "sec-cse327-3" },
  { userId: "user-sadia", sectionId: "sec-cse311-3" },
  { userId: "user-rakib", sectionId: "sec-mat216-3" },
  { userId: "user-fariha", sectionId: "sec-mat216-2" },
  { userId: "user-farhan", sectionId: "sec-eng201-1" },
  { userId: "user-sakib", sectionId: "sec-phy112-4" },
];

async function main() {
  console.log("🌱 Seeding database...");

  const passwordHash = await hashPassword(SEED_PASSWORD);

  // 1. Departments
  const deptIdByCode: Record<string, string> = { ...DEPT_ID };
  for (const d of DEPARTMENTS) {
    const dept = await prisma.department.upsert({
      where: { code: d.code },
      update: { name: d.name },
      create: d,
    });
    deptIdByCode[d.code] = dept.id;
  }
  console.log("✅ Departments");

  // 2. System settings (singleton)
  await prisma.systemSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      confirmationTimeLimitHours: 24,
      maxChainLength: 3,
      allowMultiWaySwapsGlobally: true,
      maxOpenRequestsPerStudent: 3,
      pointsLostOnCancelAfterConfirm: 15,
      pointsLostOnDecline: 5,
      minScoreForMatching: 50,
      allowedEmailDomains: ["northsouth.edu", "alumni.northsouth.edu"],
      requireVerifiedEmail: true,
      sessionLengthDays: 7,
      reminderHoursBeforeExpiry: 4,
    },
  });
  console.log("✅ System settings");

  // 3. Terms
  const now = Date.now();
  const fallTerm = await prisma.term.upsert({
    where: { name: "Fall 2026" },
    update: {},
    create: {
      id: "term-fall-2026",
      name: "Fall 2026",
      status: "ACTIVE",
      startDate: new Date("2026-09-01T00:00:00.000Z"),
      endDate: new Date("2026-12-24T00:00:00.000Z"),
      swapWindowOpen: true,
      swapWindowOpensAt: new Date("2026-09-05T08:00:00.000Z"),
      swapWindowClosesAt: new Date(now + 3 * 86400000),
    },
  });
  await prisma.term.upsert({
    where: { name: "Summer 2026" },
    update: {},
    create: {
      id: "term-summer-2026",
      name: "Summer 2026",
      status: "ENDED",
      startDate: new Date("2026-05-15T00:00:00.000Z"),
      endDate: new Date("2026-08-20T00:00:00.000Z"),
      swapWindowOpen: false,
      swapWindowOpensAt: new Date("2026-05-20T08:00:00.000Z"),
      swapWindowClosesAt: new Date("2026-05-27T18:00:00.000Z"),
    },
  });
  await prisma.term.upsert({
    where: { name: "Spring 2026" },
    update: {},
    create: {
      id: "term-spring-2026",
      name: "Spring 2026",
      status: "ENDED",
      startDate: new Date("2026-01-10T00:00:00.000Z"),
      endDate: new Date("2026-04-28T00:00:00.000Z"),
      swapWindowOpen: false,
      swapWindowOpensAt: new Date("2026-01-15T08:00:00.000Z"),
      swapWindowClosesAt: new Date("2026-01-22T18:00:00.000Z"),
    },
  });
  const ACTIVE_TERM = fallTerm.id;
  console.log("✅ Terms");

  // 4. Courses
  const courseIdByStaticId: Record<string, string> = {};
  for (const c of COURSES) {
    const course = await prisma.course.upsert({
      where: { code: c.code },
      update: { title: c.title, departmentId: deptIdByCode[c.dept], credits: c.credits, color: c.color },
      create: {
        id: c.id,
        code: c.code,
        title: c.title,
        departmentId: deptIdByCode[c.dept],
        credits: c.credits,
        color: c.color,
      },
    });
    courseIdByStaticId[c.id] = course.id;
  }
  console.log("✅ Courses");

  // 5. Sections + slots
  const sectionIdByStaticId: Record<string, string> = {};
  for (const s of SECTIONS) {
    const realCourseId = courseIdByStaticId[s.courseId] ?? s.courseId;
    const section = await prisma.section.upsert({
      where: {
        courseId_termId_sectionNumber: {
          courseId: realCourseId,
          termId: ACTIVE_TERM,
          sectionNumber: s.sectionNumber,
        },
      },
      update: {
        facultyCode: s.facultyCode,
        facultyName: s.facultyName,
        room: s.room,
        totalSeats: s.totalSeats,
        seatsLeft: s.seatsLeft,
      },
      create: {
        id: s.id,
        courseId: realCourseId,
        termId: ACTIVE_TERM,
        sectionNumber: s.sectionNumber,
        facultyCode: s.facultyCode,
        facultyName: s.facultyName,
        room: s.room,
        totalSeats: s.totalSeats,
        seatsLeft: s.seatsLeft,
      },
    });
    sectionIdByStaticId[s.id] = section.id;
    await prisma.sectionSlot.deleteMany({ where: { sectionId: section.id } });
    await prisma.sectionSlot.createMany({
      data: s.slots.map((slot) => ({ sectionId: section.id, day: slot.day, slot: slot.slot })),
    });
  }
  console.log("✅ Sections & slots");

  // 6. Users + profiles
  const userIdByStaticId: Record<string, string> = {};
  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        role: u.role,
        status: u.status,
        suspendedReason: u.suspendedReason ?? null,
        passwordHash,
        emailVerifiedAt: u.verified ? new Date() : null,
        lastLoginAt: u.lastLoginAt,
      },
      create: {
        id: u.id,
        email: u.email,
        role: u.role,
        status: u.status,
        suspendedReason: u.suspendedReason ?? null,
        passwordHash,
        emailVerifiedAt: u.verified ? new Date() : null,
        lastLoginAt: u.lastLoginAt,
      },
    });
    userIdByStaticId[u.id] = user.id;
    const existingByStudentId = await prisma.profile.findUnique({
      where: { studentId: u.studentId },
      select: { userId: true },
    });
    const studentIdTakenByOther = Boolean(
      existingByStudentId && existingByStudentId.userId !== user.id
    );
    const createStudentId = studentIdTakenByOther
      ? `${u.studentId}-${user.id}`
      : u.studentId;

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        name: u.name,
        ...(studentIdTakenByOther ? {} : { studentId: u.studentId }),
        departmentId: deptIdByCode[u.dept],
        batch: u.batch,
        phone: u.phone,
        contactVisibility: u.contactVisibility,
        preferredDays: u.preferredDays,
        preferredTimeRange: u.preferredTimeRange,
        allowMultiWaySwaps: u.allowMultiWaySwaps,
        notifyByEmail: u.notifyByEmail,
        notifyInApp: u.notifyInApp,
        reliabilityScore: u.reliability,
        totalSwapsCompleted: u.completed,
        totalSwapsCancelled: u.cancelled,
      },
      create: {
        userId: user.id,
        name: u.name,
        studentId: createStudentId,
        departmentId: deptIdByCode[u.dept],
        batch: u.batch,
        phone: u.phone,
        contactVisibility: u.contactVisibility,
        preferredDays: u.preferredDays,
        preferredTimeRange: u.preferredTimeRange,
        allowMultiWaySwaps: u.allowMultiWaySwaps,
        notifyByEmail: u.notifyByEmail,
        notifyInApp: u.notifyInApp,
        reliabilityScore: u.reliability,
        totalSwapsCompleted: u.completed,
        totalSwapsCancelled: u.cancelled,
      },
    });
  }
  console.log("✅ Users & profiles");

  // 7. Enrollments
  for (const e of ENROLLMENTS) {
    const realUserId = userIdByStaticId[e.userId] ?? e.userId;
    const realSectionId = sectionIdByStaticId[e.sectionId] ?? e.sectionId;
    await prisma.enrollment.upsert({
      where: { userId_sectionId: { userId: realUserId, sectionId: realSectionId } },
      update: {},
      create: { userId: realUserId, sectionId: realSectionId, termId: ACTIVE_TERM },
    });
  }
  console.log("✅ Enrollments");

  // 8. Swap chains
  const chains: {
    id: string;
    courseId: string;
    type: "TWO_WAY" | "THREE_WAY";
    status: "AWAITING_CONFIRMATION" | "CONFIRMED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "EXPIRED";
    expiresAt: Date;
    declinedByUserId?: string;
    cancelReason?: string;
  }[] = [
    { id: "swap-star-3way", courseId: "c-cse327", type: "THREE_WAY", status: "AWAITING_CONFIRMATION", expiresAt: new Date(now + 11 * 3600000 + 20 * 60000) },
    { id: "swap-2way-confirmed", courseId: "c-cse311", type: "TWO_WAY", status: "AWAITING_CONFIRMATION", expiresAt: new Date(now + 6 * 3600000) },
    { id: "swap-completed-history", courseId: "c-mat216", type: "THREE_WAY", status: "COMPLETED", expiresAt: new Date(now - 2 * 86400000) },
    { id: "swap-declined-chain", courseId: "c-eng201", type: "THREE_WAY", status: "CANCELLED", expiresAt: new Date(now - 4 * 86400000), declinedByUserId: "user-farhan", cancelReason: "Participant declined" },
    { id: "swap-expired-chain", courseId: "c-phy112", type: "TWO_WAY", status: "EXPIRED", expiresAt: new Date(now - 6 * 86400000), cancelReason: "Confirmation window expired" },
  ];
  for (const c of chains) {
    const realCourseId = courseIdByStaticId[c.courseId] ?? c.courseId;
    const realDeclinedByUserId = c.declinedByUserId
      ? (userIdByStaticId[c.declinedByUserId] ?? c.declinedByUserId)
      : null;
    await prisma.swapChain.upsert({
      where: { id: c.id },
      update: { status: c.status, expiresAt: c.expiresAt, cancelReason: c.cancelReason ?? null, declinedByUserId: realDeclinedByUserId },
      create: {
        id: c.id,
        termId: ACTIVE_TERM,
        courseId: realCourseId,
        type: c.type,
        status: c.status,
        expiresAt: c.expiresAt,
        declinedByUserId: realDeclinedByUserId,
        cancelReason: c.cancelReason ?? null,
      },
    });
  }
  console.log("✅ Swap chains");

  // 9. Swap requests (+ targets + events)
  const requests: {
    id: string;
    userId: string;
    heldSectionId: string;
    wanted: string[];
    status: "OPEN" | "MATCHED" | "AWAITING_CONFIRMATION" | "COMPLETED" | "CANCELLED";
    matchedSwapId?: string;
    preferredDays: ("SUN" | "MON" | "TUE" | "WED" | "THU")[];
    preferredTimeRange: "MORNING" | "AFTERNOON" | "EVENING" | "ANY";
    allowMultiWaySwaps: boolean;
    createdAt: Date;
    events: { event: string; createdAt: Date }[];
  }[] = [
    {
      id: "req-open-with-sug",
      userId: "user-tanvir",
      heldSectionId: "sec-cse327-5",
      wanted: ["sec-cse327-2", "sec-cse327-4"],
      status: "OPEN",
      preferredDays: ["SUN", "TUE"],
      preferredTimeRange: "MORNING",
      allowMultiWaySwaps: true,
      createdAt: new Date(now - 3 * 3600000),
      events: [
        { event: "Request created for CSE327 Sec 5", createdAt: new Date(now - 3 * 3600000) },
        { event: "Match engine analyzed 14 potential cycles", createdAt: new Date(now - 2 * 3600000) },
      ],
    },
    {
      id: "req-matched",
      userId: "user-tanvir",
      heldSectionId: "sec-cse311-2",
      wanted: ["sec-cse311-3"],
      status: "MATCHED",
      matchedSwapId: "swap-2way-confirmed",
      preferredDays: ["MON", "WED"],
      preferredTimeRange: "AFTERNOON",
      allowMultiWaySwaps: true,
      createdAt: new Date(now - 5 * 3600000),
      events: [
        { event: "Request created for CSE311 Sec 2", createdAt: new Date(now - 5 * 3600000) },
        { event: "Direct 2-way cycle matched with Sadia Chowdhury", createdAt: new Date(now - 2 * 3600000) },
      ],
    },
    {
      id: "req-awaiting-conf",
      userId: "user-tanvir",
      heldSectionId: "sec-cse327-5",
      wanted: ["sec-cse327-2"],
      status: "AWAITING_CONFIRMATION",
      matchedSwapId: "swap-star-3way",
      preferredDays: ["MON", "WED"],
      preferredTimeRange: "MORNING",
      allowMultiWaySwaps: true,
      createdAt: new Date(now - 24 * 3600000),
      events: [
        { event: "Request created", createdAt: new Date(now - 24 * 3600000) },
        { event: "3-Way cycle matched with Maya Rahman and Arif Hossain", createdAt: new Date(now - 45 * 60000) },
        { event: "Confirmation window opened", createdAt: new Date(now - 45 * 60000) },
      ],
    },
    {
      id: "req-completed",
      userId: "user-tanvir",
      heldSectionId: "sec-mat216-1",
      wanted: ["sec-mat216-3"],
      status: "COMPLETED",
      matchedSwapId: "swap-completed-history",
      preferredDays: ["MON", "WED"],
      preferredTimeRange: "MORNING",
      allowMultiWaySwaps: true,
      createdAt: new Date(now - 4 * 86400000),
      events: [
        { event: "Request created", createdAt: new Date(now - 4 * 86400000) },
        { event: "3-Way chain confirmed by all 3 students", createdAt: new Date(now - 3 * 86400000) },
        { event: "Routine updated automatically", createdAt: new Date(now - 3 * 86400000) },
      ],
    },
    {
      id: "req-cancelled",
      userId: "user-tanvir",
      heldSectionId: "sec-eng201-2",
      wanted: ["sec-eng201-1"],
      status: "CANCELLED",
      matchedSwapId: "swap-declined-chain",
      preferredDays: ["SUN", "TUE"],
      preferredTimeRange: "AFTERNOON",
      allowMultiWaySwaps: false,
      createdAt: new Date(now - 6 * 86400000),
      events: [
        { event: "Request created", createdAt: new Date(now - 6 * 86400000) },
        { event: "Swap chain cancelled: participant declined", createdAt: new Date(now - 5 * 86400000) },
      ],
    },
  ];
  for (const r of requests) {
    const realUserId = userIdByStaticId[r.userId] ?? r.userId;
    const realHeldSectionId = sectionIdByStaticId[r.heldSectionId] ?? r.heldSectionId;
    await prisma.swapRequest.upsert({
      where: { id: r.id },
      update: {
        status: r.status,
        matchedSwapId: r.matchedSwapId ?? null,
        preferredDays: r.preferredDays,
        preferredTimeRange: r.preferredTimeRange,
        allowMultiWaySwaps: r.allowMultiWaySwaps,
      },
      create: {
        id: r.id,
        userId: realUserId,
        termId: ACTIVE_TERM,
        heldSectionId: realHeldSectionId,
        status: r.status,
        matchedSwapId: r.matchedSwapId ?? null,
        preferredDays: r.preferredDays,
        preferredTimeRange: r.preferredTimeRange,
        allowMultiWaySwaps: r.allowMultiWaySwaps,
        createdAt: r.createdAt,
      },
    });
    await prisma.swapRequestTarget.deleteMany({ where: { requestId: r.id } });
    await prisma.swapRequestTarget.createMany({
      data: r.wanted.map((sectionId) => ({
        requestId: r.id,
        sectionId: sectionIdByStaticId[sectionId] ?? sectionId,
      })),
    });
    await prisma.swapRequestEvent.deleteMany({ where: { requestId: r.id } });
    await prisma.swapRequestEvent.createMany({
      data: r.events.map((e) => ({ requestId: r.id, event: e.event, createdAt: e.createdAt })),
    });
  }
  console.log("✅ Swap requests");

  // 10. Swap participants
  const participants: {
    id: string;
    swapChainId: string;
    userId: string;
    requestId?: string;
    givingSectionId: string;
    gettingSectionId: string;
    givingLabel: string;
    gettingLabel: string;
    status: "WAITING" | "CONFIRMED" | "DECLINED";
    respondedAt?: Date;
  }[] = [
    // star 3-way
    { id: "part-star-you", swapChainId: "swap-star-3way", userId: "user-tanvir", requestId: "req-awaiting-conf", givingSectionId: "sec-cse327-5", gettingSectionId: "sec-cse327-2", givingLabel: "CSE327 Sec 5", gettingLabel: "CSE327 Sec 2", status: "WAITING" },
    { id: "part-star-maya", swapChainId: "swap-star-3way", userId: "user-maya", givingSectionId: "sec-cse327-2", gettingSectionId: "sec-cse327-3", givingLabel: "CSE327 Sec 2", gettingLabel: "CSE327 Sec 3", status: "CONFIRMED", respondedAt: new Date(now - 40 * 60000) },
    { id: "part-star-arif", swapChainId: "swap-star-3way", userId: "user-arif", givingSectionId: "sec-cse327-3", gettingSectionId: "sec-cse327-5", givingLabel: "CSE327 Sec 3", gettingLabel: "CSE327 Sec 5", status: "CONFIRMED", respondedAt: new Date(now - 35 * 60000) },
    // 2-way confirmed
    { id: "part-2way-you", swapChainId: "swap-2way-confirmed", userId: "user-tanvir", requestId: "req-matched", givingSectionId: "sec-cse311-2", gettingSectionId: "sec-cse311-3", givingLabel: "CSE311 Sec 2", gettingLabel: "CSE311 Sec 3", status: "CONFIRMED", respondedAt: new Date(now - 100 * 60000) },
    { id: "part-2way-sadia", swapChainId: "swap-2way-confirmed", userId: "user-sadia", givingSectionId: "sec-cse311-3", gettingSectionId: "sec-cse311-2", givingLabel: "CSE311 Sec 3", gettingLabel: "CSE311 Sec 2", status: "WAITING" },
    // completed history
    { id: "part-hist-you", swapChainId: "swap-completed-history", userId: "user-tanvir", requestId: "req-completed", givingSectionId: "sec-mat216-1", gettingSectionId: "sec-mat216-3", givingLabel: "MAT216 Sec 1", gettingLabel: "MAT216 Sec 3", status: "CONFIRMED", respondedAt: new Date(now - 3 * 86400000) },
    { id: "part-hist-rakib", swapChainId: "swap-completed-history", userId: "user-rakib", givingSectionId: "sec-mat216-3", gettingSectionId: "sec-mat216-2", givingLabel: "MAT216 Sec 3", gettingLabel: "MAT216 Sec 2", status: "CONFIRMED", respondedAt: new Date(now - 3 * 86400000) },
    { id: "part-hist-fariha", swapChainId: "swap-completed-history", userId: "user-fariha", givingSectionId: "sec-mat216-2", gettingSectionId: "sec-mat216-1", givingLabel: "MAT216 Sec 2", gettingLabel: "MAT216 Sec 1", status: "CONFIRMED", respondedAt: new Date(now - 3 * 86400000) },
    // declined
    { id: "part-dec-you", swapChainId: "swap-declined-chain", userId: "user-tanvir", requestId: "req-cancelled", givingSectionId: "sec-eng201-2", gettingSectionId: "sec-eng201-1", givingLabel: "ENG201 Sec 2", gettingLabel: "ENG201 Sec 1", status: "CONFIRMED", respondedAt: new Date(now - 5 * 86400000) },
    { id: "part-dec-farhan", swapChainId: "swap-declined-chain", userId: "user-farhan", givingSectionId: "sec-eng201-1", gettingSectionId: "sec-eng201-2", givingLabel: "ENG201 Sec 1", gettingLabel: "ENG201 Sec 2", status: "DECLINED", respondedAt: new Date(now - 5 * 86400000) },
    // expired
    { id: "part-exp-you", swapChainId: "swap-expired-chain", userId: "user-tanvir", givingSectionId: "sec-phy112-1", gettingSectionId: "sec-phy112-4", givingLabel: "PHY112 Sec 1", gettingLabel: "PHY112 Sec 4", status: "WAITING" },
    { id: "part-exp-sakib", swapChainId: "swap-expired-chain", userId: "user-sakib", givingSectionId: "sec-phy112-4", gettingSectionId: "sec-phy112-1", givingLabel: "PHY112 Sec 4", gettingLabel: "PHY112 Sec 1", status: "WAITING" },
  ];
  for (const p of participants) {
    const realUserId = userIdByStaticId[p.userId] ?? p.userId;
    const realGivingSectionId = sectionIdByStaticId[p.givingSectionId] ?? p.givingSectionId;
    const realGettingSectionId = sectionIdByStaticId[p.gettingSectionId] ?? p.gettingSectionId;
    await prisma.swapParticipant.upsert({
      where: { swapChainId_userId: { swapChainId: p.swapChainId, userId: realUserId } },
      update: {
        requestId: p.requestId ?? null,
        givingSectionId: realGivingSectionId,
        gettingSectionId: realGettingSectionId,
        givingLabel: p.givingLabel,
        gettingLabel: p.gettingLabel,
        status: p.status,
        respondedAt: p.respondedAt ?? null,
      },
      create: {
        id: p.id,
        swapChainId: p.swapChainId,
        userId: realUserId,
        requestId: p.requestId ?? null,
        givingSectionId: realGivingSectionId,
        gettingSectionId: realGettingSectionId,
        givingLabel: p.givingLabel,
        gettingLabel: p.gettingLabel,
        status: p.status,
        respondedAt: p.respondedAt ?? null,
      },
    });
  }
  console.log("✅ Swap participants");

  // 11. Notifications
  const tanvirUserId = userIdByStaticId["user-tanvir"] ?? "user-tanvir";
  const notifications: {
    id: string;
    type: "MATCH_FOUND" | "CONFIRMATION_NEEDED" | "PARTNER_CONFIRMED" | "SWAP_COMPLETED" | "CHAIN_CANCELLED" | "DEADLINE_REMINDER";
    title: string;
    description: string;
    link: string;
    isRead: boolean;
    createdAt: Date;
  }[] = [
    { id: "notif-1", type: "CONFIRMATION_NEEDED", title: "Action required: Confirm your CSE327 3-way swap", description: "Maya and Arif are waiting for your confirmation. Window expires in 11h 20m.", link: "/swaps/swap-star-3way", isRead: false, createdAt: new Date(now - 40 * 60000) },
    { id: "notif-2", type: "MATCH_FOUND", title: "3-Way cycle found for CSE327", description: "We found a clash-free 3-way swap chain giving Sec 5 and getting Sec 2.", link: "/swaps/swap-star-3way", isRead: false, createdAt: new Date(now - 45 * 60000) },
    { id: "notif-3", type: "PARTNER_CONFIRMED", title: "Maya Rahman confirmed the CSE327 swap", description: "1 of 2 partners has confirmed. Only your confirmation remains.", link: "/swaps/swap-star-3way", isRead: false, createdAt: new Date(now - 25 * 60000) },
    { id: "notif-4", type: "DEADLINE_REMINDER", title: "Advising swap window closes in 3 days", description: "Make sure all open requests have enough backup sections chosen.", link: "/requests", isRead: false, createdAt: new Date(now - 4 * 3600000) },
    { id: "notif-5", type: "MATCH_FOUND", title: "Match found for CSE311", description: "Sadia Chowdhury matched your CSE311 Sec 2 request.", link: "/swaps/swap-2way-confirmed", isRead: true, createdAt: new Date(now - 2 * 3600000) },
    { id: "notif-6", type: "SWAP_COMPLETED", title: "MAT216 swap completed successfully", description: "Your routine was updated with MAT216 Section 3.", link: "/swaps/swap-completed-history", isRead: true, createdAt: new Date(now - 3 * 86400000) },
    { id: "notif-7", type: "CHAIN_CANCELLED", title: "ENG201 swap chain cancelled", description: "A participant declined the proposal. Your original section was preserved.", link: "/requests/req-cancelled", isRead: true, createdAt: new Date(now - 5 * 86400000) },
    { id: "notif-8", type: "DEADLINE_REMINDER", title: "Fall 2026 Advising window officially opened", description: "SlotSwap cycle matching engine is now live and verifying clashes.", link: "/routine", isRead: true, createdAt: new Date(now - 7 * 86400000) },
  ];
  for (const n of notifications) {
    await prisma.notification.upsert({
      where: { id: n.id },
      update: { isRead: n.isRead },
      create: { id: n.id, userId: tanvirUserId, type: n.type, title: n.title, description: n.description, link: n.link, isRead: n.isRead, createdAt: n.createdAt },
    });
  }
  console.log("✅ Notifications");

  // 12. Audit logs
  const audits: {
    id: string;
    actorId: string;
    action: "SWAP_WINDOW_OPENED" | "USER_SUSPENDED" | "SECTION_UPDATED" | "COURSE_CREATED" | "SETTINGS_CHANGED";
    targetType: "USER" | "SWAP" | "COURSE" | "SECTION" | "TERM" | "DEPARTMENT" | "SETTINGS";
    targetId: string;
    targetLabel: string;
    details: Prisma.InputJsonValue;
    createdAt: Date;
  }[] = [
    { id: "audit-1", actorId: "admin-nusrat", action: "SWAP_WINDOW_OPENED", targetType: "TERM", targetId: ACTIVE_TERM, targetLabel: "Fall 2026", details: [{ field: "swapWindowOpen", oldValue: false, newValue: true }], createdAt: new Date(now - 15 * 60000) },
    { id: "audit-2", actorId: "admin-kazi", action: "USER_SUSPENDED", targetType: "USER", targetId: userIdByStaticId["user-farhan"] ?? "user-farhan", targetLabel: "Farhan Ahmed (ENG)", details: [{ field: "status", oldValue: "ACTIVE", newValue: "SUSPENDED", reason: "Repeated cancel after confirm" }], createdAt: new Date(now - 2 * 3600000) },
    { id: "audit-3", actorId: "admin-nusrat", action: "SECTION_UPDATED", targetType: "SECTION", targetId: sectionIdByStaticId["sec-cse327-1"] ?? "sec-cse327-1", targetLabel: "CSE327 Sec 1", details: [{ field: "capacity", oldValue: 30, newValue: 35 }], createdAt: new Date(now - 5 * 3600000) },
    { id: "audit-4", actorId: "admin-sabrina", action: "COURSE_CREATED", targetType: "COURSE", targetId: courseIdByStaticId["c-cse465"] ?? "c-cse465", targetLabel: "CSE465 (Artificial Intelligence)", details: [{ summary: "Created new 3.0 credit elective for CSE department" }], createdAt: new Date(now - 24 * 3600000) },
    { id: "audit-5", actorId: "admin-nusrat", action: "SETTINGS_CHANGED", targetType: "SETTINGS", targetId: "default", targetLabel: "Matching Rules", details: [{ field: "confirmationTimeLimitHours", oldValue: 48, newValue: 24 }, { field: "reminderHoursBeforeExpiry", oldValue: 6, newValue: 4 }], createdAt: new Date(now - 28 * 3600000) },
  ];
  for (const a of audits) {
    const actor = USERS.find((u) => u.id === a.actorId)!;
    await prisma.auditLog.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        actorId: userIdByStaticId[a.actorId] ?? a.actorId,
        actorName: actor.name,
        actorRole: actor.role,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        targetLabel: a.targetLabel,
        details: a.details,
        createdAt: a.createdAt,
      },
    });
  }
  console.log("✅ Audit logs");

  console.log("🎉 Seeding completed successfully.");
  console.log(`   All seeded accounts use password: ${SEED_PASSWORD}`);
  console.log("   Admin: nusrat.jahan@northsouth.edu / Student: tanvir.hasan@northsouth.edu");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
