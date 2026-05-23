# Implemented Plans - 23 May 2026

## 1. Student / Parent Portal Implementation
* Created a complete isolated portal for students and parents.
* Built `student-auth-context.tsx` using `sessionStorage` with Roll + DOB + Class login.
* Built `use-student-data.ts` to fetch exclusively from real Firestore collections (read-only).
* Created a mobile-first layout (`student.tsx`) with bottom navigation.
* Implemented dashboard (`/student/index.tsx`), attendance calendar (`/student/attendance.tsx`), profile view (`/student/profile.tsx`), and notice board (`/student/notices.tsx`).
* **Note:** For full detailed documentation, refer to `STUDENT-PORTAL-IMPLEMENTATION.md`.

## 2. UI / Navigation Enhancements
* Added a "Student / Parent Portal" link directly to the sidebar footer in `_app.tsx` so users can access it without typing the URL.
* Reorganized the Sidebar Navigation:
  * Removed "Reports" from AI Tools and moved it into the Admin section.
  * Extracted "User Guide" out of the Admin section and placed it as a standalone item below Admin.
  * Removed the "Demo Mode - Read Only" badge from the footer.

## 3. User Guide (App Tour) Restructure
* Rewrote `tour-data.ts` to reflect the actual live app (removed demo user references).
* Shifted from paragraph descriptions to actionable bullet points (e.g., "Sidebar → Mark Attendance", "Click 'Start Scanning'").
* Added specific slides for:
  * "Who Can Access What" (Principal, Teacher, Student/Parent roles).
  * "Reports & Downloads" (Attendance registers, Profile PDFs).
* Fixed the App Tour dialog UI (`app-tour-dialog.tsx`) by setting a fixed minimum height to prevent the "Next/Back" buttons from jumping.
* Fixed the slide resetting bug by using a `useEffect` on `open` to guarantee the dialog starts on slide 1.

## 4. Git / Route Tracking Fixes
* Addressed tracking issues with `src/routeTree.gen.ts` by removing it from cache and ignoring it via `.gitignore`.
* Fixed TanStack Router type issues by ensuring all `/student/` navigations properly point to `/student`.
