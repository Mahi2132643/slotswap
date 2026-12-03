# Still Not Fixed / Remaining Issues

Updated 2026-12-03 by code traversal after the pending-task fix pass. `npx tsc --noEmit` passes; `eslint src --ext .ts,.tsx` reports **0 errors / 100 warnings / 0 files** (warnings are pre-existing repo debt, mostly `no-explicit-any`/unused vars in untouched areas).

## Fixed in this pass (no longer pending)

- Removed remaining `sessionStorage.clear()` calls from `NavigationShell` and `Navbar`.
- Added canonical `GET /api/auth/me` and switched login/register/navbar guard checks to it (profile/password update still correctly uses `/api/users/me`).
- Wired Admin Users page to server-side API params: `q`, `role`, `status`, `departmentId`, `page`, `pageSize`, `sort`; department filter is loaded dynamically from `/api/departments`.
- Fixed lint/type errors in previously flagged files (`admin-api.ts`, `api.ts`, admin requests/settings/import/page, api-doc, admin routes, domain/auth/lib/types/components touched by lint pass).
- Updated `DB_DESIGN.md` to remove stale references to deleted mock seed files.
- `tsc --noEmit` passes.

## 1. Stale / Conflicting Docs

- [ ] **`PENDING_TASKS.md` still contains many pre-fix/historical items** — it needs a full reconciliation pass to mark completed items and remove obsolete ones. Do not treat unchecked items there as current truth without code verification.
- [ ] **`STILL_NOT_FIXED.md` is now the canonical code-traversed status snapshot**; keep it updated when fixes land.

## 2. Remaining Code/Structure Debt

- [ ] **Mock-named but real API hook files** — `src/lib/mock/api.ts` and `src/lib/mock/admin-api.ts` are real fetch wrappers now; the `mock/` name/location is misleading. Legitimate helpers remain: `clash.ts`, `colors.ts`, `csv.ts`, `time.ts`.
- [ ] **Route-group/layout duplication audit** — legacy component folders (`components/dashboard`, `components/public`, `components/app`, `components/admin`) and any unused template components should be audited for dead/duplicate code after redesign.
- [ ] **Swagger/API-doc surface decision** — `src/lib/swagger-spec.ts`, `src/app/api/doc/route.ts`, `src/app/api-doc/page.tsx` still exist. Confirm product intent: keep and maintain, or remove cleanly.

## 3. Auth / Product Behavior Gaps

- [ ] **Auth endpoint consistency (partial)** — login/register/navbar guards now use `/api/auth/me`; profile/data hooks still use `/api/users/me` for profile reads/updates. This is workable, but pick/document one canonical "current user" endpoint contract.
- [ ] **Password reset email delivery in deployed env** — UI/routes exist; production depends on SMTP/Resend env config and token expiry behavior. Needs live environment verification.
- [ ] **ContactMessage `resolvedAt`** — schema has `id Int`, `status String`, `createdAt DateTime`, no `resolvedAt`. Admin contact API/UI uses `NEW/OPEN/RESOLVED` status semantics and returns `resolvedAt: null`. Add a Prisma migration/field only if resolved timestamp is required.

## 4. Admin Gaps / Polish

- [ ] **Admin users page polish** — server-side sort/filter/pagination is wired, but Change Role / suspend / delete / session revoke flows still need confirmation/loading/disabled-state polish and clearer audit feedback in UI.
- [ ] **Admin requests drawer typing** — request drawer still relies on loose/dynamic payload shapes in places; tighten shared types for the drawer model.
- [ ] **Admin terms edit scope** — swap-window edit exists; term name/dates editing and validation/audit messaging can be expanded if needed.

## 5. Domain / Product Behavior To Verify (Live Data)

- [ ] **Swap lifecycle end-to-end** — confirm/decline/expiry/atomic completion paths exist, but need live-data verification for 3-way cycles, unlock suggestions, notifications, and edge cases.
- [ ] **CSV import real DB constraints** — UI validates departments against DB; still validate duplicate section, missing course, faculty mapping, room/time overlaps with representative CSV against a real DB.
- [ ] **Seed data realism** — `prisma/seed.ts` may contain demo term/names; confirm it is not used as runtime fallback and is appropriate for target environment.

## 6. Lint / Type Debt (Repo-Wide)

- `npx tsc --noEmit` passes.
- `eslint src --ext .ts,.tsx` currently reports **0 errors / 100 warnings / 0 files**. Warnings remain pre-existing debt (mostly `@typescript-eslint/no-explicit-any`, unused vars/imports, hook dependency/style warnings in untouched areas). They do not block typecheck but should be cleaned incrementally.

## 7. Quick Verification Notes

- Searched `src` for `sessionStorage`: no hits.
- Searched tracked source/docs for `MOCK_UI`, `mockStudent`, `mockAdmin`: no runtime source hits found outside historical docs/build artifacts; ignore/regenerate `.next` artifacts.
- No live end-to-end app flow against a running DB was executed in this pass; verification is `tsc --noEmit`, targeted eslint, and code-path inspection.
