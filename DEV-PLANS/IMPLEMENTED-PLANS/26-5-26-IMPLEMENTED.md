# 🚀 Implemented Features
**Date:** 26 May 2026
**App:** Rural Student Portal (GHS Kotabagi)

---

## 🏫 Class Teacher Assignment System

1. **Removed Substitute Coverage:** Deleted the old static `/substitute` page and `use-substitute-coverage.ts` hook — it had no real effect on the app.

2. **New `class_assignments` Firestore Collection:** 3 documents (one per class — 8, 9, 10). Each stores a Main Teacher and a Substitute Teacher by email and name.

3. **Assignment Rules:**
   - Main Teacher → 1 class only. Validation blocks assigning the same teacher as main for two classes.
   - Substitute Teacher → can be assigned to multiple classes simultaneously.

4. **Login Filtering:** After a teacher logs in, `fetchMyAssignedClasses(email)` scans all 3 documents and returns which classes they are assigned to. `useStudents()` filters the student list to those classes only. Admins always see everything.

5. **New Page `/class-assignments`:** Admin-only. 3 cards (Class 8, 9, 10) showing saved teacher names in view mode. Edit button opens dropdowns to change assignments with Save/Cancel.

6. **Recruiter & Demo mode unaffected** — no email in `class_assignments` means empty array → sees all students as before.

**Files Created:** `src/hooks/use-class-assignments.ts`, `src/routes/_app/class-assignments.tsx`
**Files Modified:** `src/contexts/auth-context.tsx`, `src/hooks/use-students.ts`, `src/routes/_app.tsx`
**Files Deleted:** `src/routes/_app/substitute.tsx`, `src/hooks/use-substitute-coverage.ts`

---

## 🐛 CSV Export Column Misalignment Fix

7. **Bug:** Address fields with commas (e.g. `"12, MG Road"`) were breaking column alignment in Excel/Sheets. Fixed by adding `quotes: true` to `Papa.unparse()` in `src/lib/csv.ts`.

---

## 🔔 Student Portal — Notification Bell

8. **Bell icon** added to the student portal header, left of the logout button.

9. **Unread badge:** Red dot with count shows how many notices the student hasn't seen yet. Auto-hides when all are read.

10. **Popover on click:** Shows latest 4 notices — title, body snippet, posted by, time ago. Unread notices are highlighted. "View all notices →" link at the bottom.

11. **Mark as read logic:** Opening the popover sets `lastReadAt = now` in `localStorage` keyed by `studentId` — so tracking is per-student, not per-device.

12. **Filtering:** Only shows notices targeted at the student's class (`targetClass === student.standard` or `"all"`).

**Files Modified:** `src/routes/student.tsx`

