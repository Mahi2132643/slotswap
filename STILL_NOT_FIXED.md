# Still Not Fixed / Remaining Issues

Generated 2026-12-02 by code traversal after the dynamic-fix pass. `tsc --noEmit` passes; repo eslint reports **57 errors / 98 warnings across 57 files**.

## Fixed in this pass (no longer pending)

- Removed `MOCK_UI` middleware bypass and hardcoded JWT secret fallback.
- Removed mock `sessionStorage` auth fallbacks from login/register/navbar; logout no longer clears `sessionStorage`.
- Added `/forgot-password` and `/reset-password` pages; login honors `?next=`.
- Added resend-verification flow on verify-email/register success.
- Made profile/routine/dashboard/swap-detail/requests/new dynamic (term, departments, verification, password change, clash check, preferred time range, full sections selectable).
- Fixed `RoutineGrid` mobile empty-day check for ghost blocks.
- Admin: real student in requests, dynamic term/departments/analytics/settings fields, CSV dept validation, dynamic admin shell term/window, term swap-window edit drawer.
- Added Admin Contact Inbox (`/admin/contact`) backed by `GET/PATCH /api/admin/contact`.
- Admin user detail: added Change Role action and per-session revoke; backend route `DELETE /api/admin/users/:id/sessions/:sessionId`.
- Admin users API supports `sort` param.
- Removed dead mock stores/seeds, Redux boilerplate, `src/lib/db.ts`, `src/lib/swagger.ts`, starter SVGs, unused redux/swagger deps from `package.json`.

## 1. Stale / Conflicting Docs

- [ ] **`UNFINISHED_TASKS.md` is stale/conflicting** — partially updated but still contains old pre-fix checklists below the “Fixed” section. Replace or regenerate from this file.
- [ ] **`PENDING_TASKS.md` still has many pre-fix items unchecked** — several items are now done but not fully reconciled with the current code. Needs a pass to mark completed items and remove obsolete ones.
- [ ] **`DB_DESIGN.md` references deleted mock seed files** — points to `src/lib/mock/admin-seed.ts` and hardcoded Fall 2026. `DB_DESIGN.md:22`

## 2. Remaining Code/Structure Debt

- [ ] **Mock-named but real API hook files** — `src/lib/mock/api.ts` and `src/lib/mock/admin-api.ts` are real fetch wrappers now; the `mock/` name is misleading. Helpers `clash.ts`, `colors.ts`, `csv.ts`, `time.ts` are still used legitimately.
- [ ] **Route-group/layout duplication** — app/admin shells, nav components, and legacy component folders (`dashboard`, `public`, `app`, `admin`) should be audited for dead/duplicate components after the redesign.
- [ ] **Swagger/API-doc surface** — `src/lib/swagger-spec.ts`, `src/app/api/doc/route.ts`, `src/app/api-doc/page.tsx` remain. Confirm they are desired; if not, remove spec and deps cleanly.

## 3. Auth / Product Behavior Gaps

- [ ] **Login guard endpoint consistency** — login checks `/api/users/me`; Navbar/profile use `/api/auth/me`. Pick one canonical endpoint/pattern.
- [ ] **Password reset email delivery in deployed env** — UI/routes exist; production depends on SMTP/Resend env config and token expiry behavior.
- [ ] **ContactMessage schema has no `resolvedAt`** — admin contact UI treats status as OPEN/RESOLVED, but DB model currently has `status` string and no `resolvedAt`; API returns `resolvedAt: null`. Align schema/UI if resolved timestamps are needed.

## 4. Admin Gaps / Polish

- [ ] **Admin users page client-side sort over fetched page** — API now supports `sort`, but UI still sorts client-side over the fetched page; wire UI to pass sort/pageSize/page to API for true server-side behavior.
- [ ] **Admin user detail actions** — Change Role exists but has no confirmation dialog/audit note; per-session revoke works but has no loading/disabled state; consider adding “copy email / copy ID”.
- [ ] **Admin terms edit** — swap window edit exists; term name/dates editing and validation/audit messaging can be expanded.
- [ ] **Admin requests drawer typing** — some dynamic payloads still typed loosely in hooks; tighten shared types.

## 5. Domain / Product Behavior To Verify (Live Data)

- [ ] **Swap lifecycle end-to-end** — confirm/decline/expiry/atomic completion paths exist, but need live-data verification for 3-way cycles, unlock suggestions, notifications, and edge cases.
- [ ] **CSV import real DB constraints** — UI validates departments against DB; still validate duplicate section, missing course, faculty mapping, room/time overlaps with representative CSV.
- [ ] **Seed data realism** — `prisma/seed.ts` still contains `Fall 2026` term and demo names like `Tanvir Hasan`; fine for seed/demo, but confirm it is not used as runtime fallback.

## 6. Lint / Type Debt (Repo-Wide)

`tsc --noEmit` passes. `eslint . --ext .ts,.tsx` currently reports **57 errors / 98 warnings / 57 files**. Top files:

| File | Errors | Warnings |
|---|---:|---:|
| `src/lib/mock/admin-api.ts` | 9 | 1 |
| `src/app/admin/requests/page.tsx` | 4 | 3 |
| `src/app/api-doc/page.tsx` | 4 | 0 |
| `src/lib/mock/api.ts` | 4 | 2 |
| `src/lib/domain/audit.ts` | 3 | 0 |
| `src/app/admin/contact/page.tsx` | 2 | 0 |
| `src/app/admin/sections/import/page.tsx` | 2 | 5 |
| `src/app/api/admin/sections/import/route.ts` | 2 | 0 |
| `src/components/admin/AdminCommon.tsx` | 2 | 0 |
| `src/components/dashboard/AppSidebar.tsx` | 2 | 2 |
| `src/lib/domain/matching.ts` | 2 | 0 |
| `src/lib/mock/csv.ts` | 2 | 0 |
| `src/types/admin.ts` | 2 | 5 |

Common patterns: `any` types, unused vars/imports, React hook purity/set-state-in-effect issues in older pages, and a few API/domain typing gaps.

## 7. Quick Verification Notes

- Searched tracked source/docs for `MOCK_UI`, `mockStudent`, `mockAdmin`, `slotswap_admin_store`, `slotswap_mock_store`, `NEXT_PUBLIC_MOCK_UI`, `Reset demo data`: no runtime source hits; old strings remain in `.next` build artifacts (ignore/regenerate).
- `sessionStorage` is no longer used in `src`.
- No `TODO/FIXME/HACK` markers found in `src`.
- I did not run a live end-to-end app flow against a running DB in this pass; verification is `tsc --noEmit`, targeted eslint on touched files clean, and code-path inspection.