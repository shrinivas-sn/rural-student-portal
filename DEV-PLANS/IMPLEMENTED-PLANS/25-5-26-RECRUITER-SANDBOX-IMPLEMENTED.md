# Recruiter Sandbox Mode — Implemented Plan
**Date:** 25 May 2026
**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-RECRUITER-SANDBOX-PLAN.md`

---

## Problem We Were Solving

The app had two modes:
1. **Real school mode** — protected behind Google login. Cannot be shared publicly.
2. **Demo mode** — read-only. Recruiters could not create, edit, or experience the real teacher workflow.

Recruiters reviewing portfolios have very little time. Asking them to log in or request access was a friction barrier. We needed a way for a recruiter to click one link and immediately experience the full, writable staff dashboard — without touching any real school data.

---

## What We Built

A **zero-friction, fully isolated recruiter sandbox** activated by a single URL parameter.

### The Recruiter Journey
1. Recruiter clicks `yourapp.lovable.app?mode=recruiter` from the portfolio/resume.
2. App detects the `?mode=recruiter` URL param and sets a session flag.
3. Firebase Auth is **skipped entirely** — no login required.
4. The recruiter is given a **hardcoded `teacher` role** — admin tools are hidden.
5. All their reads and writes go to `recruiter_*` Firestore collections — completely isolated.
6. Real school data and demo data are **100% untouched**.
7. The sandbox comes **pre-seeded** with 10 fictional students, 200 attendance records, and 3 notices.

### Admin Control
- A **"Recruiter Sandbox"** card was added to the Staff Management page (Admin only).
- Admin can reset the sandbox at any time with one button click + confirmation dialog.
- Reset wipes all `recruiter_*` collections and re-seeds fresh data.

---

## How It Was Implemented

### Architecture Pattern Used
A **feature flag** approach — one codebase, one Firebase project, one deployment.
The flag `isRecruiter` (boolean) flows from the URL param through the auth context to every data hook.
When `isRecruiter = false` (i.e., for all real users), **zero lines of recruiter code execute**.

### Files Created (NEW — safe to delete to fully revert)
| File | Purpose |
|------|---------|
| `src/hooks/use-recruiter-mode.ts` | Detects `?mode=recruiter` from URL, stores flag in `sessionStorage` under key `recruiter_mode` |
| `src/lib/recruiter-seed.ts` | Static fictional seed data — 10 students, attendance generator function, 3 notices |

### Files Modified (changes to EXISTING files)
| File | What Changed |
|------|-------------|
| `src/lib/collections.ts` | `getCollectionName()` got a new optional 3rd param `isRecruiter = false`. When true, returns `recruiter_${baseName}`. No change to existing 2-param calls. |
| `src/contexts/auth-context.tsx` | Added `isRecruiter: boolean` to context interface. In `AuthProvider`, checks `isRecruiterMode()` on mount. If true: skips Firebase Auth, sets `role = "teacher"`, sets `isDemoMode = false`, skips loading state. |
| `src/hooks/use-students.ts` | Every hook pulls `isRecruiter` from `useAuth()` and passes it to `getCollectionName()`. The standalone `fetchAttendanceForDate()` and `fetchTodayAttendanceIds()` got an optional `isRecruiter = false` 3rd param. |
| `src/hooks/use-notices.ts` | Same pattern as use-students — `isRecruiter` pulled from `useAuth()` and passed to `getCollectionName()`. |
| `src/components/attendance/attendance-scanner.tsx` | Pulls `isRecruiter` from `useAuth()`. Both `getCollectionName("attendance", ...)` calls in the scanner now pass `isRecruiter`. |
| `src/lib/cloudinary.ts` | Added a guard at the top of `uploadFileToCloudinary()` that checks `sessionStorage.getItem("recruiter_mode") === "1"` and returns `null` immediately if true. |
| `src/routes/_app/staff.tsx` | Added `isResetting` state, `handleResetSandbox()` async function, and the amber "Recruiter Sandbox" card with `AlertDialog` confirmation at the bottom of the page. |

---

## How to FULLY REVERT This Feature
> ⚠️ Give this section to any AI to safely remove the recruiter feature without breaking anything else.

### Step 1 — Delete the two new files entirely
```
DELETE: src/hooks/use-recruiter-mode.ts
DELETE: src/lib/recruiter-seed.ts
```

### Step 2 — Revert `src/lib/collections.ts`
Remove the `isRecruiter` parameter. Restore the original:
```ts
export function getCollectionName(baseName: string, isDemoMode: boolean): string {
  return isDemoMode ? `demo_${baseName}` : baseName;
}
```

### Step 3 — Revert `src/contexts/auth-context.tsx`
- Remove the import: `import { isRecruiterMode } from "@/hooks/use-recruiter-mode";`
- Remove `isRecruiter: boolean` from the `AuthContextValue` interface.
- Remove `const recruiter = isRecruiterMode();` from `AuthProvider`.
- Restore original state initializers:
  ```ts
  const [role, setRole] = useState<StaffRole | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [loading, setLoading] = useState(true);
  ```
- Remove the `if (recruiter) return;` guard inside `useEffect`.
- Remove `isRecruiter: recruiter` from the context provider value.

### Step 4 — Revert `src/hooks/use-students.ts`
- In every hook, change `const { isDemoMode, isRecruiter } = useAuth();` back to `const { isDemoMode } = useAuth();`
- Remove `isRecruiter` from all `getCollectionName()` calls (3rd argument).
- Restore `studentsKey()` to only accept `isDemoMode: boolean`.
- Remove `isRecruiter` from the `useEffect` dependency array in `useStudents()`.
- Restore `fetchAttendanceForDate()` and `fetchTodayAttendanceIds()` to their original 2-param signatures.

### Step 5 — Revert `src/hooks/use-notices.ts`
- Same as Step 4 — remove all `isRecruiter` references, restore original 2-param `getCollectionName()` calls.

### Step 6 — Revert `src/components/attendance/attendance-scanner.tsx`
- Change `const { isDemoMode, isRecruiter } = useAuth();` back to `const { isDemoMode } = useAuth();`
- Remove `isRecruiter` from both `getCollectionName()` calls.

### Step 7 — Revert `src/lib/cloudinary.ts`
- Remove the 4-line recruiter guard block at the top of `uploadFileToCloudinary()`:
  ```ts
  // Block uploads in recruiter sandbox — no binary storage for sandbox sessions.
  if (typeof window !== "undefined" && sessionStorage.getItem("recruiter_mode") === "1") {
    return null;
  }
  ```

### Step 8 — Revert `src/routes/_app/staff.tsx`
- Remove these imports: `addDoc`, `collection`, `deleteDoc`, `getDocs`, `serverTimestamp` from `firebase/firestore`, `getDb` from `@/lib/firebase`, and the three seed data imports from `@/lib/recruiter-seed`.
- Remove `RefreshCw` and `FlaskConical` from the lucide-react imports.
- Remove `const [isResetting, setIsResetting] = useState(false);`
- Remove the entire `handleResetSandbox` async function and its comments.
- Remove the entire "Recruiter Sandbox Card" JSX block at the bottom of the return statement.
- Revert `CardHeader` and `CardTitle` from the `@/components/ui/card` import if they were not there originally (they were added as part of this feature).

### Step 9 — Clean up Firestore (optional)
In the Firebase Console, manually delete these collections if they exist:
- `recruiter_students`
- `recruiter_attendance`
- `recruiter_notices`

---

## Safety Guarantee
All changes in Steps 2–8 are strictly additive — they add an optional third param or add an early-return guard. The original 2-argument call signature of `getCollectionName()` still works identically. Reverting is safe and will not break any real school or demo mode functionality.
