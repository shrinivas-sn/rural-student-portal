# 🛠️ Today's Fix & Feature Plan
**Date:** 22 May 2026
**App:** Rural Student Portal (GHS Kotabagi)
**Session Goal:** Fix the routing bug + implement the next batch of planned features

---

## 🐛 Bug Fix — Attendance Route Conflict

### Bug: Reports → Class Card redirects to Scanner instead of Report Page

**Root Cause:**
TanStack Router treats `attendance.tsx` as a layout parent of `attendance.$classId.tsx`.
Since `attendance.tsx` has no `<Outlet />`, the child route (`attendance.$classId.tsx`) never renders.

**Fix:**
Rename `attendance.tsx` → `attendance_.tsx`
The trailing underscore breaks the parent-child nesting in TanStack Router file conventions.

**Files:**
- `src/routes/_app/attendance.tsx` → rename to `src/routes/_app/attendance_.tsx`
- Update the `createFileRoute` string inside the file from `"/_app/attendance"` to match the new path

**Risk:** Low — single file rename, zero logic change.

---

## ✨ Features to Implement (from remaining dev plan backlog)

### Feature 1 — Global Student Search (Command Dialog)
**Plan ref:** Item #16 — `18-5-26-UX-FEATURES-AND-DATA-PLAN.md`
- Wire up the existing search bar in the Header (`_app.tsx` line 351 — currently `readOnly`)
- Build `src/components/layout/global-search.tsx` — Command dialog (cmdk already installed)
- Search across all students by name, roll number, class
- Navigate directly to student profile on select
**Files:** `_app.tsx`, `components/layout/global-search.tsx`

---

### Feature 2 — Low Attendance Alerts (<75% flagging)
**Plan ref:** Item #22 — `18-5-26-UX-FEATURES-AND-DATA-PLAN.md`
- On the dashboard, flag any class where today's attendance rate < 75% with a warning badge
- On the attendance report page, highlight students with consistently low attendance
- No new data needed — computed from existing `useAttendanceForDate` hook
**Files:** `routes/_app/index.tsx`, `routes/_app/attendance.$classId.tsx`

---

### Feature 3 — Auto Sign-Out After Inactivity
**Plan ref:** Item #25 — `18-5-26-SECURITY-PERFORMANCE-ACCESSIBILITY-PLAN.md`
- After 30 minutes of no interaction, sign the user out and redirect to home
- Use `mousemove`, `keydown`, `touchstart` events to reset a timer
- Only applies to real signed-in users (not demo mode)
- Show a 60-second warning toast before signing out ("You'll be signed out in 60s")
**Files:** `contexts/auth-context.tsx` or a new `hooks/use-idle-timeout.ts`

---

### Feature 4 — Fix Attendance `staleTime` for Past Dates
**Plan ref:** Item #31 — `18-5-26-SECURITY-PERFORMANCE-ACCESSIBILITY-PLAN.md`
- Currently `useAttendanceForDate` uses the same `staleTime` for all dates
- Past dates (not today) never change — they should be cached forever (`staleTime: Infinity`)
- Today's date should have a short staleTime (e.g., 30s) to stay live
- One-line fix in `hooks/use-students.ts`
**Files:** `src/hooks/use-students.ts`

---

## 📋 Implementation Order

| # | Task | Risk | Effort |
|---|---|---|---|
| 1 | Rename `attendance.tsx` → `attendance_.tsx` (routing bug) | Low | 5 min |
| 2 | Fix `staleTime` for past dates | Low | 5 min |
| 3 | Global search command dialog | Medium | 30 min |
| 4 | Low attendance alerts on dashboard | Low | 15 min |
| 5 | Auto sign-out after inactivity | Medium | 20 min |

---

*Plan created: 22 May 2026 | GHS Kotabagi Student Portal*
*Total items today: 1 bug fix + 4 features*
