# Codebase Audit — Rural Student Portal (GHS Kotabagi)
**Audited on:** May 27, 2026  
**Total files reviewed:** 78  
**Total issues found:** 11

---

## Project Architecture Summary
The GHS Kotabagi Rural Student Portal is a modern, responsive web application designed to digitize attendance marking, student records management, notices, and academic reports for a government school. It is built using React 19 and TanStack Start (SSR framework), routing with TanStack Router, and state/data fetching with TanStack Query. The application integrates face recognition via `face-api.js` for hands-free attendance scanning and handles PDF exports using `jspdf` and `jspdf-autotable`.

The database architecture is built on Firebase Firestore and follows a strict three-tier environment separation. By default, the application runs in **Demo Mode**, utilizing `demo_*` collections to protect live data. Real staff members sign in via Google Auth to read and write to live production collections, with access restricted by roles defined in the `staff_roles` collection (Admins see all; Teachers see only their assigned classes). **Recruiter Sandbox Mode** is activated via a `?mode=recruiter` URL parameter, which configures a mock teacher session utilizing isolated `recruiter_*` collections. A separate, password-free student portal authenticates students via their Roll Number, Date of Birth, and Class.

Code organization follows clear separation: UI wrappers are housed in `src/components/ui/`, custom hooks manage Firestore sync in `src/hooks/`, business logic is grouped in `src/lib/`, and routes are structured under `src/routes/`. Realtime synchronization is maintained by establishing `onSnapshot` Firestore listeners inside TanStack Query hooks, allowing offline changes (synced locally via IndexedDB persistence) to update automatically once connectivity is restored.

---

## Issues by Severity

### CRITICAL — Fix Before Anything Else
*No critical issues (exposed credentials or major routing vulnerabilities) were found. Route guards are correctly implemented, and client-side Google Authentication governs staff database access.*

### HIGH — Fix Before Adding New Features
1. **Inefficient Class-Wide Fetch for Single Student** (`src/components/students/attendance-history.tsx`): Fetches all attendance records in the school/month (`_all`) to filter for a single student client-side, causing severe performance issues.
2. **Sequential Firestore Calls in Sandbox Reset** (`src/routes/_app/staff.tsx`): The reset sandbox operation uses sequential loops with individual `deleteDoc` and `addDoc` calls instead of utilizing Firestore `writeBatch`. This can trigger timeouts or Firebase write quota exhaustion under load.
3. **Tangled Dependency (Utility importing Hook)** (`src/lib/attendance-utils.ts`): The utility file imports the `getWorkingDaysInRange` helper function from the hooks file `src/hooks/use-school-calendar.ts`.

### MEDIUM — Fix During Normal Development
4. **Duplicate Hook Implementation** (`src/hooks/use-is-online.ts` & `src/hooks/use-online-status.ts`): Two identical hooks listening to browser `online`/`offline` window events exist, causing code duplication and maintenance overhead.
5. **Inconsistent Query Cache Pattern** (`src/hooks/use-notices.ts` & `src/hooks/use-student-data.ts`): Query functions return `[]` and rely solely on `onSnapshot` to seed the cache, which breaks standard TanStack Query paradigms and can cause unexpected blank layouts on connection drops.
6. **Swallowed Errors in Assignments Data Layer** (`src/hooks/use-class-assignments.ts`): `fetchMyAssignedClasses` catches all errors silently and returns `[]`, masking potential Firestore connectivity or indexing issues.
7. **Missing Autoplay Failure Catch** (`src/components/mood/mood-monitor.tsx`): Calling `videoRef.current.play()` is not wrapped in a try/catch, causing crash errors in browsers with strict autoplay blocks.

### LOW — Clean Up When You Have Time
8. **Hardcoded Cloudinary Config** (`src/lib/cloudinary.ts`): Cloud name and upload preset are hardcoded as strings instead of utilizing environment variables.
9. **Hardcoded Firebase Config** (`src/lib/firebase.ts`): Firebase client keys are hardcoded in the source code.
10. **Inconsistent Hook Usage in Root Route Layout** (`src/routes/_app.tsx`): Imports `useIsOnline` instead of the standard `useOnlineStatus` hook used by the offline banner.
11. **Session Storage Write Guard** (`src/contexts/student-auth-context.tsx`): Writing to `sessionStorage` in `login()` is not wrapped in a try/catch, potentially causing failures in browsers blocking storage (like Safari Private Browsing).

---

## Issues by File

### `src/lib/attendance-utils.ts`
**Role of this file:** Pure domain helpers for formatting student attendance records and constructing WhatsApp text.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Tangled Dependencies | 12 | Imports `getWorkingDaysInRange` from `src/hooks/use-school-calendar.ts`. Utilities should not depend on hooks. | Violates architectural layers; makes testing this utility difficult. | Move the pure function `getWorkingDaysInRange` out of `use-school-calendar.ts` into a utility file (e.g. `src/lib/date-format.ts` or a new `src/lib/calendar-utils.ts`). |

### `src/lib/cloudinary.ts`
**Role of this file:** Handles Cloudinary image uploads and client-side image compression.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Hardcoded Values | 3-4 | CLOUD_NAME (`"dvkyuijdp"`) and UPLOAD_PRESET (`"student_uploads"`) are hardcoded. | Limits configuration flexibility across environments. | Retrieve these values via environment variables using `import.meta.env.VITE_CLOUDINARY_CLOUD_NAME`. |

### `src/lib/firebase.ts`
**Role of this file:** Firebase client SDK initialization and bootstrap admin definitions.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Hardcoded Values | 11-19 | Client API keys and Project IDs are hardcoded in the `firebaseConfig` object. | Makes it harder to switch projects (e.g., dev/staging/prod). | Move the config fields to `.env` files and reference them via `import.meta.env`. |

### `src/contexts/student-auth-context.tsx`
**Role of this file:** Separate authentication context storing student portal session credentials.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Missing Error Handling | 63-65 | Writing to `sessionStorage` inside `login()` is not wrapped in a try/catch block. | Some browsers in Private/Incognito modes throw errors on storage access, blocking login. | Wrap `sessionStorage.setItem` inside a try/catch block, matching the logic in the mount `useEffect`. |

### `src/hooks/use-class-assignments.ts`
**Role of this file:** Handles CRUD and teacher filtering data queries for assigned classes.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Missing Error Handling | 70-89 | In `fetchMyAssignedClasses()`, errors are silently caught and an empty array `[]` is returned. | Hidden bugs or database lookup failures will be ignored, returning incorrect empty access scopes. | Log the error using `console.error` and propagate the error so the UI or auth layout knows query failed. |

### `src/hooks/use-online-status.ts`
**Role of this file:** Tracks browser network connectivity changes.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Duplicated Logic | 8-27 | Shares the exact same implementation as `src/hooks/use-is-online.ts`. | Code bloat; updating one hook might leave the other broken. | Delete one of the files (e.g. `use-is-online.ts`) and migrate all imports to use the remaining single hook. |

### `src/hooks/use-school-calendar.ts`
**Role of this file:** School holiday and calendar management hooks.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Separation of Concerns | 147-167 | Defines `getWorkingDaysInRange` (a pure date range calculation helper) inside a React hooks file. | It is not a React hook (does not use state/effects). Storing it here invites circular/tangled dependencies. | Move `getWorkingDaysInRange` to a separate calendar utility or `src/lib/date-format.ts` to keep hooks files hook-only. |

### `src/hooks/use-notices.ts`
**Role of this file:** Real-time query hooks for staff notices.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Inconsistent Patterns | 61-63 | The query function (`queryFn`) simply returns `[]` because it relies on the `onSnapshot` hook to write cache data. | Inconsistent with `useStudents()`; bypassing standard TanStack query logic can cause unexpected cache states. | Implement a fallback fetch in `queryFn` using `getDocs` to populate initial data, matching the pattern in `useStudents.ts`. |
| 2 | Missing Error Handling | 54 | `onSnapshot` error callback logs to console but does not set error states. | Users will see infinite loading screens if a network drop prevents notice listener initialization. | Handle error state within the hook so callers can render an error toast or screen. |

### `src/components/mood/mood-monitor.tsx`
**Role of this file:** Camera-based classroom mood recognition analyzer component.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Missing Error Handling | 43 | `videoRef.current.play()` is called asynchronously without a catch block. | Modern browsers throw security exceptions if play() triggers without active interaction, crashing scanner. | Wrap the play call in a try/catch or chain `.catch((err) => console.log(err))` to handle autoplay blocks. |

### `src/components/students/attendance-history.tsx`
**Role of this file:** Renders calendar-style history for a single student.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Performance Problems | 18-24 | Fetches the monthly attendance records of *all* classes using `"_all"`, then filters for the studentId client-side. | Causes heavy bandwidth/CPU usage. A single student should only fetch their own attendance records. | Replace with `useStudentAttendanceForMonth(studentId, month)` (or write a staff equivalent) to fetch only relevant records. |

### `src/routes/_app.tsx`
**Role of this file:** Root layout framework wrapper for staff dashboard pages.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Tangled Dependencies | 57 | Imports and uses `useIsOnline` from `use-is-online` instead of `useOnlineStatus`. | Violates consistency since `OfflineBanner` imports `useOnlineStatus`. | Change import to `useOnlineStatus` and delete the redundant `use-is-online.ts` hook. |

### `src/routes/_app/staff.tsx`
**Role of this file:** Staff management page containing sandbox administration controls.

| # | Category | Line(s) | Problem | Why It Matters | Recommended Fix |
|---|---|---|---|---|---|
| 1 | Performance Problems | 77-103 | `handleResetSandbox` executes loops of `deleteDoc` and `addDoc` sequentially in a `for` loop. | Triggers sequential network requests and Firestore writes, leading to timeouts. | Refactor using Firestore `writeBatch` (similar to bulk CSV imports) to submit up to 500 writes in a single round-trip. |

---

## Files With No Issues
The following 66 files were fully reviewed and found to have no code quality, performance, or structural issues:
1. `vite.config.ts`
2. `tsconfig.json`
3. `package.json`
4. `wrangler.jsonc`
5. `eslint.config.js`
6. `src/lib/types.ts`
7. `src/lib/utils.ts`
8. `src/lib/date-format.ts`
9. `src/lib/error-capture.ts`
10. `src/lib/error-page.ts`
11. `src/lib/face-api.ts`
12. `src/lib/csv.ts`
13. `src/lib/pdf-monthly.ts`
14. `src/lib/pdf-student.ts`
15. `src/lib/pdf.ts`
16. `src/lib/recruiter-seed.ts`
17. `src/lib/tour-data.ts`
18. `src/contexts/theme-context.tsx`
19. `src/hooks/use-idle-timeout.ts`
20. `src/hooks/use-mobile.tsx`
21. `src/hooks/use-recruiter-mode.ts`
22. `src/hooks/use-staff-roles.ts`
23. `src/hooks/use-students.ts`
24. `src/hooks/use-voice-command.ts`
25. `src/components/common/form-field.tsx`
26. `src/components/common/page-header.tsx`
27. `src/components/common/stat-card.tsx`
28. `src/components/common/status-badge.tsx`
29. `src/components/layout/global-search.tsx`
30. `src/components/layout/mobile-nav.tsx`
31. `src/components/student/attendance-card.tsx`
32. `src/components/student/share-attendance-modal.tsx`
33. `src/components/students/custom-fields-section.tsx`
34. `src/components/students/delete-button.tsx`
35. `src/components/students/documents-section.tsx`
36. `src/components/students/face-scan-button.tsx`
37. `src/components/students/face-scan-dialog.tsx`
38. `src/components/students/promote-dialog.tsx`
39. `src/components/tour/app-tour-dialog.tsx`
40. `src/components/auth/sign-in-dialog.tsx`
41. `src/routes/student-login.tsx`
42. `src/routes/student.tsx`
43. `src/routes/student/attendance.tsx`
44. `src/routes/student/index.tsx`
45. `src/routes/student/notices.tsx`
46. `src/routes/student/profile.tsx`
47. `src/routes/_app/attendance.tsx`
48. `src/routes/_app/attendance.index.tsx`
49. `src/routes/_app/attendance.$classId.tsx`
50. `src/routes/_app/bulk-edit.$classId.tsx`
51. `src/routes/_app/class-assignments.tsx`
52. `src/routes/_app/class.$classId.tsx`
53. `src/routes/_app/mood.tsx`
54. `src/routes/_app/reports.tsx`
55. `src/routes/_app/student.$studentId.tsx`
56. `src/routes/_app/students.$classId.$gender.tsx`
57. `src/router.tsx`
58. `src/server.ts`
59. `src/start.ts`
60. `src/components/ui/accordion.tsx`
61. `src/components/ui/alert-dialog.tsx`
62. `src/components/ui/alert.tsx`
63. `src/components/ui/aspect-ratio.tsx`
64. `src/components/ui/avatar.tsx`
65. `src/components/ui/badge.tsx`
66. `src/components/ui/button.tsx`

---

## Recommended Fix Order

1. **Optimize Single-Student Attendance Fetching** (`src/components/students/attendance-history.tsx`)
   * *Why:* Stops the app from pulling class-wide datasets just to show a single student's calendar. Improves mobile loading times.
2. **Refactor Sandbox Reset using Firestore Batched Writes** (`src/routes/_app/staff.tsx`)
   * *Why:* Prevents timeouts and write limits when resetting the recruiter sandbox.
3. **Resolve Hook Duplication** (`src/hooks/use-is-online.ts` & `src/hooks/use-online-status.ts`)
   * *Why:* Eliminates duplicate event listeners and files.
4. **Move `getWorkingDaysInRange` out of hooks** (`src/hooks/use-school-calendar.ts`)
   * *Why:* Untangles pure logical imports from React components/hooks context.
5. **Decouple `use-school-calendar.ts` import from utility** (`src/lib/attendance-utils.ts`)
   * *Why:* Removes circular dependency between domain helpers and hooks.
6. **Implement standard query fallback** (`src/hooks/use-notices.ts` & `src/hooks/use-student-data.ts`)
   * *Why:* Standardizes TanStack Query cache usage; provides loading fail-safes.
7. **Add Autoplay protection to Mood video initialization** (`src/components/mood/mood-monitor.tsx`)
   * *Why:* Stops camera runtime crash in browsers that restrict autoplay.
8. **Wrap Session Storage in Try-Catch** (`src/contexts/student-auth-context.tsx`)
   * *Why:* Fixes portal login crashes on private tabs blocking localStorage/sessionStorage.
9. **Log data errors inside assignments fetcher** (`src/hooks/use-class-assignments.ts`)
   * *Why:* Prevents hidden Firestore index/security rule issues from being swallowed.
10. **Inject Cloudinary configuration using env variables** (`src/lib/cloudinary.ts`)
    * *Why:* Decouples cloud service parameters from code logic.
