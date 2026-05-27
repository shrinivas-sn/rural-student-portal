# Codebase Audit Fixes Reference — Rural Student Portal

This document outlines the fixes implemented to resolve the 11 issues identified during the codebase audit of the GHS Kotabagi Rural Student Portal. All changes were designed to keep application logic and user experiences fully intact while upgrading performance, stability, error handling, and environment isolation.

---

## Completed Fixes by Severity

### HIGH — Performance & Architectural Integrity

#### 1. Inefficient Class-Wide Fetch for Single Student
* **File Changed:** [`src/components/students/attendance-history.tsx`](file:///e:/rural-student-portal/src/components/students/attendance-history.tsx)
* **Problem:** The student calendar page fetched the entire school/month attendance data (`_all` class filter) and filtered it client-side. This degraded network performance and client-side processing speeds significantly.
* **Resolution:** Replaced `useAttendanceForMonth("_all", month)` with `useStudentAttendanceForMonthStaff(studentId, month)`. This hook uses a Firestore query targeted specifically to the student's ID, avoiding fetching class-wide records.

#### 2. Sequential Firestore Calls in Sandbox Reset
* **File Changed:** [`src/routes/_app/staff.tsx`](file:///e:/rural-student-portal/src/routes/_app/staff.tsx)
* **Problem:** Resetting the recruiter sandbox deleted and re-seeded hundreds of documents in sequential loop operations (`deleteDoc`, `addDoc`), triggering sequential network roundtrips prone to timeout issues.
* **Resolution:** Refactored `handleResetSandbox` using Firestore `writeBatch`. Deletions and insertions are compiled into batches of up to 400 operations and committed in single network requests. Pre-generated document references are used for seeding student data in parallel, avoiding intermediate network fetches.

#### 3. Tangled Dependency (Utility importing Hook)
* **Files Changed:** [`src/lib/attendance-utils.ts`](file:///e:/rural-student-portal/src/lib/attendance-utils.ts), [`src/hooks/use-school-calendar.ts`](file:///e:/rural-student-portal/src/hooks/use-school-calendar.ts), and [`src/lib/calendar-utils.ts`](file:///e:/rural-student-portal/src/lib/calendar-utils.ts) (New)
* **Problem:** The pure utility file `attendance-utils.ts` imported `getWorkingDaysInRange` from `use-school-calendar.ts`, establishing a circular/tangled dependency between utility layers and hooks.
* **Resolution:** Moved `getWorkingDaysInRange` into a new pure calendar utility file `src/lib/calendar-utils.ts`. The calendar hook `use-school-calendar.ts` now re-exports `getWorkingDaysInRange` from the new utility to support backward compatibility. The utility `attendance-utils.ts` was refactored to import from `@/lib/calendar-utils` instead of the hooks file.

---

### MEDIUM — System Stability & Cache Patterns

#### 4. Duplicate Hook Implementation
* **Files Changed:** `src/hooks/use-is-online.ts` (Deleted), [`src/routes/_app.tsx`](file:///e:/rural-student-portal/src/routes/_app.tsx)
* **Problem:** `use-is-online.ts` and `use-online-status.ts` were duplicate files containing the exact same network listener logic.
* **Resolution:** Deleted `src/hooks/use-is-online.ts` and updated all dependencies to use the single standardized `useOnlineStatus` hook instead.

#### 5. Inconsistent Query Cache Pattern
* **Files Changed:** [`src/hooks/use-notices.ts`](file:///e:/rural-student-portal/src/hooks/use-notices.ts) and [`src/hooks/use-student-data.ts`](file:///e:/rural-student-portal/src/hooks/use-student-data.ts)
* **Problem:** Query hooks for notices returned `[]` in their `queryFn` and bypassed TanStack Query caching paradigms, relying purely on side-effect `onSnapshot` updates. If `onSnapshot` encountered initial loading errors, users saw infinite spinner screens.
* **Resolution:** Refactored query functions to run initial fetches using `getDocs`, seeding the cache properly and handling errors natively. The error callbacks in `onSnapshot` have been updated to call `queryClient.refetchQueries` to trigger standard query errors.

#### 6. Swallowed Errors in Assignments Data Layer
* **Files Changed:** [`src/hooks/use-class-assignments.ts`](file:///e:/rural-student-portal/src/hooks/use-class-assignments.ts), [`src/contexts/auth-context.tsx`](file:///e:/rural-student-portal/src/contexts/auth-context.tsx)
* **Problem:** In `fetchMyAssignedClasses`, query exceptions were caught silently and returned `[]`. In `auth-context.tsx`, these unhandled async steps could cause the authentication listener to crash, leaving the initial loading state stuck in `true` indefinitely.
* **Resolution:** Updated `fetchMyAssignedClasses` to print detailed query error descriptions to the console and propagate the error. Wrapped the authentication listener handler in `auth-context.tsx` in a try-catch-finally block to guarantee `setLoading(false)` always runs, gracefully falling back to a safe logged-out state in case of connection dropouts.

#### 7. Missing Autoplay Failure Catch
* **File Changed:** [`src/components/mood/mood-monitor.tsx`](file:///e:/rural-student-portal/src/components/mood/mood-monitor.tsx)
* **Problem:** Calling `videoRef.current.play()` asynchronously without error guards caused application crashes in privacy-first web browsers that block media autoplay policies.
* **Resolution:** Wrapped `videoRef.current.play()` in a try-catch block to suppress playback interruption and autoplay block failures.

---

### LOW — Credentials & Environment Security

#### 8. Hardcoded Cloudinary Config
* **File Changed:** [`src/lib/cloudinary.ts`](file:///e:/rural-student-portal/src/lib/cloudinary.ts)
* **Problem:** The Cloudinary Cloud Name and Upload Preset strings were hardcoded in the codebase.
* **Resolution:** Bound the configuration properties to Vite environment variables:
  * `import.meta.env.VITE_CLOUDINARY_CLOUD_NAME`
  * `import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET`
  * Retained existing strings as default fallbacks to ensure local development requires zero initial setup.

#### 9. Hardcoded Firebase Config
* **File Changed:** [`src/lib/firebase.ts`](file:///e:/rural-student-portal/src/lib/firebase.ts)
* **Problem:** Client-side Firebase configuration API keys and IDs were hardcoded.
* **Resolution:** Configured the configuration properties to read from Vite environment variables (e.g. `import.meta.env.VITE_FIREBASE_API_KEY`) while providing the current live project settings as safe fallback defaults.

#### 10. Inconsistent Hook Usage in Root Layout
* **File Changed:** [`src/routes/_app.tsx`](file:///e:/rural-student-portal/src/routes/_app.tsx)
* **Problem:** Root route framework layout imported and used the redundant `useIsOnline` hook instead of `useOnlineStatus`.
* **Resolution:** Re-routed the network check to use the standard `useOnlineStatus` hook.

#### 11. Session Storage Write Guard
* **File Changed:** [`src/contexts/student-auth-context.tsx`](file:///e:/rural-student-portal/src/contexts/student-auth-context.tsx)
* **Problem:** Writing to `sessionStorage` in `login()` and `logout()` was not protected. If storage access was blocked (e.g., Safari Private Browsing mode), it threw fatal errors that blocked logging in.
* **Resolution:** Wrapped `sessionStorage.setItem` and `sessionStorage.removeItem` in try-catch blocks to guarantee private tab browsers can log in and use the application cleanly.
