# Quick Fixes — 26 May 2026

---

- **Class Teacher Assignment Feature:** Implemented class teacher assignment system replacing the old static Substitute Coverage feature.
  - Admin can assign a **Main Teacher** (1 class only) and a **Substitute Teacher** (can cover multiple classes) to each class (8, 9, 10) from a new "Class Assignments" page.
  - When a teacher logs in, they automatically see only their assigned class(es) of students.
  - Admins and unassigned teachers continue to see all classes.
  - Main teacher duplicate validation: saving the same teacher as main for two classes shows an error.
  - UI shows saved state as labelled boxes with Edit/Cancel toggles — dropdowns only appear in edit mode.
  - Recruiter and Demo modes are unaffected.
  - Files created: `src/hooks/use-class-assignments.ts`, `src/routes/_app/class-assignments.tsx`
  - Files modified: `src/contexts/auth-context.tsx`, `src/hooks/use-students.ts`, `src/routes/_app.tsx`
  - Files deleted: `src/routes/_app/substitute.tsx`, `src/hooks/use-substitute-coverage.ts`
  - Reference Plan: `DEV-PLANS/DEVELOPMENT-PLANS/26-5-26-CLASS-ASSIGNMENT-PLAN.md`

- **CSV Export Column Misalignment Fix:** Fields like `address` containing commas (e.g. `"12, MG Road, Kotabagi"`) were splitting into extra columns and shifting all subsequent data to the right. Fixed by adding `quotes: true` to `Papa.unparse()` in `src/lib/csv.ts` — all fields are now always wrapped in double quotes, making internal commas safe.
