# SlotSwap — Database Design Specification

Complete PostgreSQL + Prisma database design extending the existing schema in [prisma/schema.prisma](prisma/schema.prisma) to support all dynamic Student and Admin features currently mocked in `src/lib/mock/*`.

---

## 1. Existing vs. New Tables

### Already Implemented in `prisma/schema.prisma` & Live PostgreSQL (`public` schema)
| Model | Existing Columns | Used By |
| --- | --- | --- |
| `Department` | `id`, `code` (unique), `name`, `createdAt` | `/api/departments`, `Profile` |
| `User` | `id`, `email` (unique), `emailVerifiedAt`, `passwordHash`, `role`, `status`, `suspendedReason`, `lastLoginAt`, `createdAt`, `updatedAt` | `/api/auth/*`, `/api/users/me`, `/api/admin/users/*` |
| `Profile` | `userId` (PK), `name`, `studentId` (unique), `departmentId`, `batch`, `phone`, `contactVisibility`, `preferredDays` (`String[]`), `preferredTimeRange`, `allowMultiWaySwaps`, `notifyByEmail`, `notifyInApp`, `reliabilityScore`, `totalSwapsCompleted`, `totalSwapsCancelled`, `createdAt`, `updatedAt` | `/api/users/me`, `/api/admin/users/*` |
| `Session` | `id`, `userId`, `userAgent`, `ip`, `createdAt`, `lastActiveAt`, `expiresAt`, `revokedAt` | `/api/auth/sessions/*`, `/api/admin/users/[id]/sessions` |
| `AuthToken` | `id`, `userId`, `type`, `tokenHash` (unique), `expiresAt`, `usedAt`, `createdAt` | `/api/auth/verify-email`, `reset-password` |
| `ContactMessage` | `id` (Int autoincrement), `name`, `email`, `subject`, `message`, `status`, `createdAt` | `/api/contact` |

### New Tables Needed for Full Dynamic Functionality
| Model | Replaces Mock / Static Source |
| --- | --- |
| `Term` | `initialTerms` in [admin-seed.ts](src/lib/mock/admin-seed.ts), hardcoded `"Fall 2026"` & 3-day banner |
| `Course` | `initialCourses` in [admin-seed.ts](src/lib/mock/admin-seed.ts) |
| `Section` & `SectionSlot` | `catalogSections` in [seed.ts](src/lib/mock/seed.ts) & `TimeSlotSchedule` |
| `Enrollment` | `initialEnrollments` in [seed.ts](src/lib/mock/seed.ts) (`useRoutine`) |
| `SwapRequest`, `SwapRequestTarget`, `SwapRequestEvent` | `initialRequests` in [seed.ts](src/lib/mock/seed.ts) (`useRequests`) |
| `SwapChain` & `SwapParticipant` | `createInitialSwaps()` in [seed.ts](src/lib/mock/seed.ts) (`useSwaps`) |
| `Notification` | `initialNotifications` in [seed.ts](src/lib/mock/seed.ts) (`useNotifications`) |
| `AuditLog` | `initialAuditLogs` in [admin-seed.ts](src/lib/mock/admin-seed.ts) (`useAdminAuditLogs`) |
| `SystemSettings` | `initialSystemSettings` in [admin-seed.ts](src/lib/mock/admin-seed.ts) (`useAdminSettings`) |

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    Department ||--o{ Profile : "belongs to"
    Department ||--o{ Course : "offers"

    User ||--o| Profile : "has"
    User ||--o{ Session : "owns"
    User ||--o{ AuthToken : "owns"
    User ||--o{ Enrollment : "enrolled in"
    User ||--o{ SwapRequest : "posts"
    User ||--o{ SwapParticipant : "participates in"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "performs (actor)"

    Term ||--o{ Section : "schedules"
    Term ||--o{ Enrollment : "scoped to"
    Term ||--o{ SwapRequest : "scoped to"
    Term ||--o{ SwapChain : "scoped to"

    Course ||--o{ Section : "has sections"
    Course ||--o{ SwapChain : "for course"

    Section ||--o{ SectionSlot : "meets at"
    Section ||--o{ Enrollment : "holds"
    Section ||--o{ SwapRequest : "heldSection"
    Section ||--o{ SwapRequestTarget : "wantedSection"
    Section ||--o{ SwapParticipant : "giving / getting"

    SwapRequest ||--o{ SwapRequestTarget : "wants"
    SwapRequest ||--o{ SwapRequestEvent : "timeline"
    SwapChain ||--o{ SwapRequest : "matched requests"
    SwapChain ||--o{ SwapParticipant : "cycle members"
```

---

## 3. Enums

### Existing Enums (Keep As-Is)
- `Role`: `STUDENT`, `ADMIN`
- `AccountStatus`: `ACTIVE`, `SUSPENDED`
- `ContactVisibility`: `HIDDEN`, `AFTER_CONFIRMATION`
- `TimeRange`: `MORNING`, `AFTERNOON`, `EVENING`, `ANY`
- `TokenType`: `EMAIL_VERIFY`, `PASSWORD_RESET`

### New Enums
- `DayOfWeek`: `SUN`, `MON`, `TUE`, `WED`, `THU`, `FRI`, `SAT`
- `TermStatus`: `ACTIVE`, `UPCOMING`, `ENDED`
- `RequestStatus`: `OPEN`, `MATCHED`, `AWAITING_CONFIRMATION`, `COMPLETED`, `CANCELLED`
- `SwapType`: `TWO_WAY`, `THREE_WAY`
- `SwapStatus`: `AWAITING_CONFIRMATION`, `CONFIRMED`, `COMPLETED`, `DECLINED`, `CANCELLED`, `EXPIRED`
- `ParticipantStatus`: `WAITING`, `CONFIRMED`, `DECLINED`
- `NotificationType`: `MATCH_FOUND`, `CONFIRMATION_NEEDED`, `PARTNER_CONFIRMED`, `SWAP_COMPLETED`, `CHAIN_CANCELLED`, `DEADLINE_REMINDER`
- `AuditTargetType`: `USER`, `SWAP`, `COURSE`, `SECTION`, `TERM`, `DEPARTMENT`, `SETTINGS`
- `AuditActionType`:
  - `USER_ROLE_CHANGED`, `USER_SUSPENDED`, `USER_REACTIVATED`, `USER_DELETED`, `USER_SESSIONS_REVOKED`, `USER_STUDENT_ID_CHANGED`
  - `COURSE_CREATED`, `COURSE_UPDATED`, `COURSE_DELETED`
  - `SECTION_CREATED`, `SECTION_UPDATED`, `SECTION_DELETED`, `SECTIONS_IMPORTED`
  - `SWAP_FORCE_CANCELLED`
  - `SETTINGS_CHANGED`, `SWAP_WINDOW_OPENED`, `SWAP_WINDOW_CLOSED`
  - `TERM_CREATED`, `TERM_ACTIVATED`
  - `DEPARTMENT_CREATED`, `DEPARTMENT_UPDATED`, `DEPARTMENT_DELETED`

---

## 4. Detailed Table Specifications

### 4.1 `Term`
Controls the active semester, advising dates, and whether students can post requests or confirm swaps.
- `id`: `String @id @default(cuid())`
- `name`: `String @unique` (e.g. `"Fall 2026"`)
- `status`: `TermStatus @default(UPCOMING)`
- `startDate`: `DateTime`
- `endDate`: `DateTime`
- `swapWindowOpen`: `Boolean @default(false)`
- `swapWindowOpensAt`: `DateTime`
- `swapWindowClosesAt`: `DateTime`
- `createdAt`, `updatedAt`: `DateTime`
- **Indexes / Rules:** `@@index([status])`. Application service enforces at most **one** `Term` with `status = ACTIVE` inside a transaction (`SET_ACTIVE_TERM`).

### 4.2 `Course`
Master university course catalog.
- `id`: `String @id @default(cuid())`
- `code`: `String @unique` (uppercase, e.g. `"CSE327"`)
- `title`: `String`
- `departmentId`: `String` → `Department.id` (`onDelete: Restrict`)
- `credits`: `Int @default(3)` (1–4)
- `color`: `String @default("marker-blue")`
- `createdAt`, `updatedAt`: `DateTime`
- **Note:** `sectionsCount` and `openRequestsCount` shown in `/admin/courses` are computed dynamically via Prisma `_count` / aggregations rather than stored redundantly.

### 4.3 `Section` & `SectionSlot`
Term-scoped class sections and normalized weekly time slots.
- `Section`:
  - `id`: `String @id @default(cuid())`
  - `courseId`: `String` → `Course.id` (`onDelete: Cascade` or `Restrict` if active requests exist)
  - `termId`: `String` → `Term.id` (`onDelete: Cascade`)
  - `sectionNumber`: `Int` (1–99)
  - `facultyCode`: `String` (e.g. `"MRK"`)
  - `facultyName`: `String?`
  - `room`: `String` (e.g. `"SAC401"`)
  - `totalSeats`: `Int` (1–200)
  - `seatsLeft`: `Int` (`0 <= seatsLeft <= totalSeats`)
  - `createdAt`, `updatedAt`: `DateTime`
  - **Constraints:** `@@unique([courseId, termId, sectionNumber])`, `@@index([termId, courseId])`
- `SectionSlot`:
  - `id`: `String @id @default(cuid())`
  - `sectionId`: `String` → `Section.id` (`onDelete: Cascade`)
  - `day`: `DayOfWeek`
  - `slot`: `String` (e.g. `"08:30-10:00"`, `"10:00-11:30"`, `"11:30-13:00"`, `"13:00-14:30"`, `"14:30-16:00"`)
  - **Constraints:** `@@unique([sectionId, day, slot])`, `@@index([day, slot])`

### 4.4 `Enrollment`
Student's registered sections for a given term (baseline for Routine Grid and clash checking).
- `id`: `String @id @default(cuid())`
- `userId`: `String` → `User.id` (`onDelete: Cascade`)
- `sectionId`: `String` → `Section.id` (`onDelete: Cascade`)
- `termId`: `String` → `Term.id` (`onDelete: Cascade`)
- `enrolledAt`: `DateTime @default(now())`
- **Constraints:** `@@unique([userId, sectionId])`, `@@index([userId, termId])`
- **Business Rule:** Before inserting, API checks that no existing enrollment in the same `termId` shares a `(day, slot)` in `SectionSlot` and that the student is not already enrolled in another section of the same `courseId`.

### 4.5 `SwapRequest`, `SwapRequestTarget`, & `SwapRequestEvent`
- `SwapRequest`:
  - `id`: `String @id @default(cuid())`
  - `userId`: `String` → `User.id` (`onDelete: Cascade`)
  - `termId`: `String` → `Term.id` (`onDelete: Cascade`)
  - `heldSectionId`: `String` → `Section.id` (`onDelete: Cascade`)
  - `status`: `RequestStatus @default(OPEN)`
  - `preferredDays`: `DayOfWeek[] @default([])`
  - `preferredTimeRange`: `TimeRange @default(ANY)`
  - `allowMultiWaySwaps`: `Boolean @default(true)`
  - `matchedSwapId`: `String?` → `SwapChain.id` (`onDelete: SetNull`)
  - `createdAt`, `updatedAt`: `DateTime`
  - **Indexes:** `@@index([userId, status])`, `@@index([termId, status, heldSectionId])`
- `SwapRequestTarget` (wanted sections):
  - `requestId`: `String` → `SwapRequest.id` (`onDelete: Cascade`)
  - `sectionId`: `String` → `Section.id` (`onDelete: Cascade`)
  - **Primary Key:** `@@id([requestId, sectionId])`, `@@index([sectionId])`
- `SwapRequestEvent` (timeline log):
  - `id`: `String @id @default(cuid())`
  - `requestId`: `String` → `SwapRequest.id` (`onDelete: Cascade`)
  - `event`: `String`
  - `createdAt`: `DateTime @default(now())`
  - **Index:** `@@index([requestId, createdAt])`
- **Note on `SwapSuggestion`:** Calculated dynamically by querying open requests on the same course whose `heldSection` clashes with none of the student's other enrollments and unlocks a 2-way or 3-way cycle.

### 4.6 `SwapChain` & `SwapParticipant`
Atomic 2-way or 3-way closed cycle proposals.
- `SwapChain`:
  - `id`: `String @id @default(cuid())`
  - `termId`: `String` → `Term.id` (`onDelete: Cascade`)
  - `courseId`: `String` → `Course.id` (`onDelete: Cascade`)
  - `type`: `SwapType` (`TWO_WAY` | `THREE_WAY`)
  - `status`: `SwapStatus @default(AWAITING_CONFIRMATION)`
  - `expiresAt`: `DateTime`
  - `declinedByUserId`: `String?` → `User.id` (`onDelete: SetNull`)
  - `cancelReason`: `String?`
  - `createdAt`, `updatedAt`: `DateTime`
  - **Indexes:** `@@index([termId, status])`, `@@index([status, expiresAt])`
- `SwapParticipant`:
  - `id`: `String @id @default(cuid())`
  - `swapChainId`: `String` → `SwapChain.id` (`onDelete: Cascade`)
  - `userId`: `String` → `User.id` (`onDelete: Cascade`)
  - `requestId`: `String?` → `SwapRequest.id` (`onDelete: SetNull`)
  - `givingSectionId`: `String?` → `Section.id` (`onDelete: SetNull`, preserves swap history if a section/course is later deleted)
  - `gettingSectionId`: `String?` → `Section.id` (`onDelete: SetNull`)
  - `givingLabel`: `String` (snapshot e.g. `"CSE327 Sec 5"`)
  - `gettingLabel`: `String` (snapshot e.g. `"CSE327 Sec 2"`)
  - `status`: `ParticipantStatus @default(WAITING)`
  - `respondedAt`: `DateTime?`
  - **Constraints:** `@@unique([swapChainId, userId])`, `@@index([userId, status])`

### 4.7 `Notification`
In-app alerts for students.
- `id`: `String @id @default(cuid())`
- `userId`: `String` → `User.id` (`onDelete: Cascade`)
- `type`: `NotificationType`
- `title`: `String`
- `description`: `String`
- `link`: `String` (e.g. `"/swaps/<id>"`, `"/requests/<id>"`)
- `isRead`: `Boolean @default(false)`
- `createdAt`: `DateTime @default(now())`
- **Index:** `@@index([userId, isRead, createdAt])`

### 4.8 `AuditLog`
Immutable administrative action log.
- `id`: `String @id @default(cuid())`
- `actorId`: `String?` → `User.id` (`onDelete: SetNull`)
- `actorName`: `String` (snapshot so history stays readable if actor is deleted)
- `actorRole`: `Role`
- `action`: `AuditActionType`
- `targetType`: `AuditTargetType`
- `targetId`: `String?`
- `targetLabel`: `String`
- `details`: `Json?` (`{ field?: string; oldValue?: unknown; newValue?: unknown; reason?: string; summary?: string }[]`)
- `createdAt`: `DateTime @default(now())`
- **Indexes:** `@@index([action, createdAt])`, `@@index([targetType, targetId])`

### 4.9 `SystemSettings`
Singleton institutional configuration row (`id = "default"`).
- `id`: `String @id @default("default")`
- `confirmationTimeLimitHours`: `Int @default(24)`
- `maxChainLength`: `Int @default(3)` (2 or 3)
- `allowMultiWaySwapsGlobally`: `Boolean @default(true)`
- `maxOpenRequestsPerStudent`: `Int @default(3)`
- `pointsLostOnCancelAfterConfirm`: `Int @default(15)`
- `pointsLostOnDecline`: `Int @default(5)`
- `minScoreForMatching`: `Int @default(50)`
- `allowedEmailDomains`: `String[] @default(["northsouth.edu", "alumni.northsouth.edu"])`
- `requireVerifiedEmail`: `Boolean @default(true)`
- `sessionLengthDays`: `Int @default(7)`
- `reminderHoursBeforeExpiry`: `Int @default(4)`
- `updatedAt`: `DateTime @updatedAt`

---

## 5. Complete Updated `prisma/schema.prisma` Reference

> **Important:** There is currently no `prisma/migrations/` folder (the 6 existing tables in PostgreSQL were pushed without migration history). Use `npx prisma db push` (or baseline existing tables before `prisma migrate dev`) and `npx prisma generate` with [prisma7.config.ts](prisma7.config.ts) so existing `Department`, `User`, `Profile`, `Session`, `AuthToken`, and `ContactMessage` data is preserved. Existing `Profile.preferredDays` remains `String[]` to avoid altering existing column data.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// ---------- Existing Enums (Unchanged) ----------
enum Role {
  STUDENT
  ADMIN
}

enum AccountStatus {
  ACTIVE
  SUSPENDED
}

enum ContactVisibility {
  HIDDEN
  AFTER_CONFIRMATION
}

enum TimeRange {
  MORNING
  AFTERNOON
  EVENING
  ANY
}

enum TokenType {
  EMAIL_VERIFY
  PASSWORD_RESET
}

// ---------- New Enums ----------
enum DayOfWeek {
  SUN
  MON
  TUE
  WED
  THU
  FRI
  SAT
}

enum TermStatus {
  ACTIVE
  UPCOMING
  ENDED
}

enum RequestStatus {
  OPEN
  MATCHED
  AWAITING_CONFIRMATION
  COMPLETED
  CANCELLED
}

enum SwapType {
  TWO_WAY
  THREE_WAY
}

enum SwapStatus {
  AWAITING_CONFIRMATION
  CONFIRMED
  COMPLETED
  DECLINED
  CANCELLED
  EXPIRED
}

enum ParticipantStatus {
  WAITING
  CONFIRMED
  DECLINED
}

enum NotificationType {
  MATCH_FOUND
  CONFIRMATION_NEEDED
  PARTNER_CONFIRMED
  SWAP_COMPLETED
  CHAIN_CANCELLED
  DEADLINE_REMINDER
}

enum AuditTargetType {
  USER
  SWAP
  COURSE
  SECTION
  TERM
  DEPARTMENT
  SETTINGS
}

enum AuditActionType {
  USER_ROLE_CHANGED
  USER_SUSPENDED
  USER_REACTIVATED
  USER_DELETED
  USER_SESSIONS_REVOKED
  USER_STUDENT_ID_CHANGED
  COURSE_CREATED
  COURSE_UPDATED
  COURSE_DELETED
  SECTION_CREATED
  SECTION_UPDATED
  SECTION_DELETED
  SECTIONS_IMPORTED
  SWAP_FORCE_CANCELLED
  SETTINGS_CHANGED
  SWAP_WINDOW_OPENED
  SWAP_WINDOW_CLOSED
  TERM_CREATED
  TERM_ACTIVATED
  DEPARTMENT_CREATED
  DEPARTMENT_UPDATED
  DEPARTMENT_DELETED
}

// ---------- Existing Models (Preserved + Back-Relations Added) ----------
model Department {
  id        String    @id @default(cuid())
  code      String    @unique
  name      String
  profiles  Profile[]
  courses   Course[]
  createdAt DateTime  @default(now())
}

model User {
  id               String            @id @default(cuid())
  email            String            @unique
  emailVerifiedAt  DateTime?
  passwordHash     String
  role             Role              @default(STUDENT)
  status           AccountStatus     @default(ACTIVE)
  suspendedReason  String?
  lastLoginAt      DateTime?
  createdAt        DateTime          @default(now())
  updatedAt        DateTime          @updatedAt
  profile          Profile?
  sessions         Session[]
  tokens           AuthToken[]
  enrollments      Enrollment[]
  swapRequests     SwapRequest[]
  swapParticipants SwapParticipant[]
  declinedSwaps    SwapChain[]       @relation("DeclinedSwaps")
  notifications    Notification[]
  auditLogs        AuditLog[]
}

model Profile {
  userId              String            @id
  user                User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  name                String
  studentId           String            @unique
  departmentId        String
  department          Department        @relation(fields: [departmentId], references: [id])
  batch               String
  phone               String?
  contactVisibility   ContactVisibility @default(HIDDEN)
  preferredDays       String[]          @default([])
  preferredTimeRange  TimeRange         @default(ANY)
  allowMultiWaySwaps  Boolean           @default(true)
  notifyByEmail       Boolean           @default(true)
  notifyInApp         Boolean           @default(true)
  reliabilityScore    Int               @default(100)
  totalSwapsCompleted Int               @default(0)
  totalSwapsCancelled Int               @default(0)
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt

  @@index([departmentId])
}

model Session {
  id           String    @id @default(cuid())
  userId       String
  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  userAgent    String?
  ip           String?
  createdAt    DateTime  @default(now())
  lastActiveAt DateTime  @default(now())
  expiresAt    DateTime
  revokedAt    DateTime?

  @@index([userId])
  @@index([expiresAt])
}

model AuthToken {
  id        String    @id @default(cuid())
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      TokenType
  tokenHash String    @unique
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime  @default(now())

  @@index([userId, type])
}

model ContactMessage {
  id        Int      @id @default(autoincrement())
  name      String
  email     String
  subject   String
  message   String
  status    String   @default("NEW")
  createdAt DateTime @default(now())
}

// ---------- New Models ----------

model Term {
  id                 String        @id @default(cuid())
  name               String        @unique
  status             TermStatus    @default(UPCOMING)
  startDate          DateTime
  endDate            DateTime
  swapWindowOpen     Boolean       @default(false)
  swapWindowOpensAt  DateTime
  swapWindowClosesAt DateTime
  sections           Section[]
  enrollments        Enrollment[]
  swapRequests       SwapRequest[]
  swapChains         SwapChain[]
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt

  @@index([status])
}

model Course {
  id           String      @id @default(cuid())
  code         String      @unique
  title        String
  departmentId String
  department   Department  @relation(fields: [departmentId], references: [id], onDelete: Restrict)
  credits      Int         @default(3)
  color        String      @default("marker-blue")
  sections     Section[]
  swapChains   SwapChain[]
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt

  @@index([departmentId])
}

model Section {
  id                  String              @id @default(cuid())
  courseId            String
  course              Course              @relation(fields: [courseId], references: [id], onDelete: Cascade)
  termId              String
  term                Term                @relation(fields: [termId], references: [id], onDelete: Cascade)
  sectionNumber       Int
  facultyCode         String
  facultyName         String?
  room                String
  totalSeats          Int
  seatsLeft           Int
  slots               SectionSlot[]
  enrollments         Enrollment[]
  heldInRequests      SwapRequest[]       @relation("HeldSection")
  wantedInRequests    SwapRequestTarget[]
  givingParticipants  SwapParticipant[]   @relation("GivingSection")
  gettingParticipants SwapParticipant[]   @relation("GettingSection")
  createdAt           DateTime            @default(now())
  updatedAt           DateTime            @updatedAt

  @@unique([courseId, termId, sectionNumber])
  @@index([termId, courseId])
}

model SectionSlot {
  id        String    @id @default(cuid())
  sectionId String
  section   Section   @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  day       DayOfWeek
  slot      String

  @@unique([sectionId, day, slot])
  @@index([day, slot])
}

model Enrollment {
  id         String   @id @default(cuid())
  userId     String
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  sectionId  String
  section    Section  @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  termId     String
  term       Term     @relation(fields: [termId], references: [id], onDelete: Cascade)
  enrolledAt DateTime @default(now())

  @@unique([userId, sectionId])
  @@index([userId, termId])
}

model SwapRequest {
  id                 String              @id @default(cuid())
  userId             String
  user               User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  termId             String
  term               Term                @relation(fields: [termId], references: [id], onDelete: Cascade)
  heldSectionId      String
  heldSection        Section             @relation("HeldSection", fields: [heldSectionId], references: [id], onDelete: Cascade)
  status             RequestStatus       @default(OPEN)
  preferredDays      DayOfWeek[]         @default([])
  preferredTimeRange TimeRange           @default(ANY)
  allowMultiWaySwaps Boolean             @default(true)
  matchedSwapId      String?
  matchedSwap        SwapChain?          @relation(fields: [matchedSwapId], references: [id], onDelete: SetNull)
  wantedTargets      SwapRequestTarget[]
  events             SwapRequestEvent[]
  participants       SwapParticipant[]
  createdAt          DateTime            @default(now())
  updatedAt          DateTime            @updatedAt

  @@index([userId, status])
  @@index([termId, status, heldSectionId])
}

model SwapRequestTarget {
  requestId String
  request   SwapRequest @relation(fields: [requestId], references: [id], onDelete: Cascade)
  sectionId String
  section   Section     @relation(fields: [sectionId], references: [id], onDelete: Cascade)
  createdAt DateTime    @default(now())

  @@id([requestId, sectionId])
  @@index([sectionId])
}

model SwapRequestEvent {
  id        String      @id @default(cuid())
  requestId String
  request   SwapRequest @relation(fields: [requestId], references: [id], onDelete: Cascade)
  event     String
  createdAt DateTime    @default(now())

  @@index([requestId, createdAt])
}

model SwapChain {
  id               String            @id @default(cuid())
  termId           String
  term             Term              @relation(fields: [termId], references: [id], onDelete: Cascade)
  courseId         String
  course           Course            @relation(fields: [courseId], references: [id], onDelete: Cascade)
  type             SwapType
  status           SwapStatus        @default(AWAITING_CONFIRMATION)
  expiresAt        DateTime
  declinedByUserId String?
  declinedByUser   User?             @relation("DeclinedSwaps", fields: [declinedByUserId], references: [id], onDelete: SetNull)
  cancelReason     String?
  participants     SwapParticipant[]
  matchedRequests  SwapRequest[]
  createdAt        DateTime          @default(now())
  updatedAt        DateTime          @updatedAt

  @@index([termId, status])
  @@index([status, expiresAt])
}

model SwapParticipant {
  id               String            @id @default(cuid())
  swapChainId      String
  swapChain        SwapChain         @relation(fields: [swapChainId], references: [id], onDelete: Cascade)
  userId           String
  user             User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  requestId        String?
  request          SwapRequest?      @relation(fields: [requestId], references: [id], onDelete: SetNull)
  givingSectionId  String?
  givingSection    Section?          @relation("GivingSection", fields: [givingSectionId], references: [id], onDelete: SetNull)
  gettingSectionId String?
  gettingSection   Section?          @relation("GettingSection", fields: [gettingSectionId], references: [id], onDelete: SetNull)
  givingLabel      String
  gettingLabel     String
  status           ParticipantStatus @default(WAITING)
  respondedAt      DateTime?

  @@unique([swapChainId, userId])
  @@index([userId, status])
}

model Notification {
  id          String           @id @default(cuid())
  userId      String
  user        User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  type        NotificationType
  title       String
  description String
  link        String
  isRead      Boolean          @default(false)
  createdAt   DateTime         @default(now())

  @@index([userId, isRead, createdAt])
}

model AuditLog {
  id          String          @id @default(cuid())
  actorId     String?
  actor       User?           @relation(fields: [actorId], references: [id], onDelete: SetNull)
  actorName   String
  actorRole   Role
  action      AuditActionType
  targetType  AuditTargetType
  targetId    String?
  targetLabel String
  details     Json?
  createdAt   DateTime        @default(now())

  @@index([action, createdAt])
  @@index([targetType, targetId])
}

model SystemSettings {
  id                           String   @id @default("default")
  confirmationTimeLimitHours   Int      @default(24)
  maxChainLength               Int      @default(3)
  allowMultiWaySwapsGlobally   Boolean  @default(true)
  maxOpenRequestsPerStudent    Int      @default(3)
  pointsLostOnCancelAfterConfirm Int    @default(15)
  pointsLostOnDecline          Int      @default(5)
  minScoreForMatching          Int      @default(50)
  allowedEmailDomains          String[] @default(["northsouth.edu", "alumni.northsouth.edu"])
  requireVerifiedEmail         Boolean  @default(true)
  sessionLengthDays            Int      @default(7)
  reminderHoursBeforeExpiry    Int      @default(4)
  updatedAt                    DateTime @updatedAt
}
```

---

## 6. Critical Transactional & Privacy Rules

1. **Atomic Swap Confirmation (`POST /api/swaps/[id]/confirm`):**
   - Run inside `prisma.$transaction`:
     1. Lock/check `SwapChain.status === AWAITING_CONFIRMATION` and `expiresAt > now()`.
     2. Re-verify `gettingSection` has no schedule clash with the participant's current `Enrollment`s (excluding `givingSection`).
     3. Mark `SwapParticipant.status = CONFIRMED` and `respondedAt = now()`.
     4. If **all** participants are now `CONFIRMED`:
        - Update `SwapChain.status = COMPLETED`.
        - Swap `Enrollment.sectionId` from `givingSectionId` → `gettingSectionId` for every participant.
        - Mark linked `SwapRequest.status = COMPLETED` and insert `SwapRequestEvent`s.
        - Increment `Profile.totalSwapsCompleted` for all participants.
        - Create `SWAP_COMPLETED` notifications for all participants.
2. **Atomic Decline / Expiry (`POST /api/swaps/[id]/decline` or expiry job):**
   - Mark `SwapChain.status = DECLINED` / `CANCELLED` / `EXPIRED`, record `declinedByUserId`, deduct reliability points (`pointsLostOnDecline` or `pointsLostOnCancelAfterConfirm`) clamped `>= 0`, increment `Profile.totalSwapsCancelled` for the declining/timed-out participant(s), return other participants' `SwapRequest`s back to `OPEN` (`matchedSwapId = null`), and emit `CHAIN_CANCELLED` notifications.
3. **Contact Privacy Enforcement:**
   - Never return partner `phone` in `/api/swaps/[id]` unless `SwapChain.status === "COMPLETED"` **and** the partner's `Profile.contactVisibility === "AFTER_CONFIRMATION"`.
4. **Department Deletion Guard:**
   - Block `DELETE /api/admin/departments/[id]` when `_count.profiles > 0 || _count.courses > 0`.
5. **Audit Trail Enforcement:**
   - Every admin mutation (`/api/admin/users/*`, `/terms`, `/departments`, `/courses`, `/sections`, `/swaps/[id]/force-cancel`, `/settings`) must write an `AuditLog` row in the same `prisma.$transaction`.
