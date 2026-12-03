# Remaining Work

Code-traversed snapshot: **2026-12-03**.  
Baseline verification: `npx tsc --noEmit` passes; `npx eslint src --ext .ts,.tsx` reports **0 errors / 100 warnings** (warnings are pre-existing debt). No live DB/end-to-end flow was executed in this pass.

## 1. Live Verification (Needs Running App + Real DB/Env)

- [ ] **Swap lifecycle E2E** — Verify confirm/decline/expiry/atomic completion with live data, including 3-way cycles, unlock suggestions, notifications, and edge cases.
- [ ] **CSV import with real DB constraints** — Test representative CSV against real DB for duplicate sections, missing course/faculty mappings, room/time overlaps, and transaction behavior.
- [ ] **Password reset email delivery** — Verify forgot/reset flow in deployed environment (SMTP/Resend config, token delivery, expiry, and reset success).

## 2. Admin Polish

- [ ] **Admin users action UX** — Add confirmation/loading/disabled states and clearer audit feedback for Change Role, Suspend/Reactivate, Delete, and session revoke actions.
- [ ] **Admin requests drawer typing** — Tighten shared types for request drawer payloads; remove remaining loose/dynamic typing in the drawer path.
- [ ] **Admin terms edit scope** — Expand term editing beyond swap window if needed (term name/dates), with validation and audit messaging.

## 3. Code/Structure Cleanup

- [ ] **Rename/move misleading mock-named hooks** — `src/lib/mock/api.ts` and `src/lib/mock/admin-api.ts` are real fetch hooks; move/rename them (keep legitimate helpers: `clash.ts`, `colors.ts`, `csv.ts`, `time.ts`).
- [ ] **Legacy component/layout audit** — Audit `components/dashboard`, `components/public`, `components/app`, `components/admin` for dead/duplicate components after redesign.
- [ ] **Swagger/API-doc surface decision** — Decide whether to keep and maintain `src/lib/swagger-spec.ts`, `src/app/api/doc/route.ts`, `src/app/api-doc/page.tsx`, or remove them cleanly.

## 4. Docs & Contracts

- [ ] **Reconcile `PENDING_TASKS.md`** — It contains historical/pre-fix items. Mark completed items, remove obsolete ones, or archive it; keep `STILL_NOT_FIXED.md`/this file as current truth.
- [ ] **Document auth endpoint contract** — `/api/auth/me` is now used for auth guards; `/api/users/me` is used for profile read/update. Document the canonical contract or consolidate intentionally.
- [ ] **ContactMessage `resolvedAt` decision** — Schema currently has `status String` and no `resolvedAt`; admin contact API/UI uses `NEW/OPEN/RESOLVED` and returns `resolvedAt: null`. Add Prisma migration/field only if resolved timestamp is required.

## 5. Quality Debt

- [ ] **Repo lint warnings (100)** — Incrementally clean pre-existing `@typescript-eslint/no-explicit-any`, unused vars/imports, and hook/style warnings in untouched areas. Keep `tsc --noEmit` and lint errors at zero.
- [ ] **Seed/runtime boundary check** — Confirm `prisma/seed.ts` demo data is not used as a runtime fallback and is appropriate for target environments.
