# 🔐 Role-Based Access Control (RBAC) Plan
**Feature:** Dynamic Staff & Permission Management
**Date Planned:** 22 May 2026
**Goal:** Allow the Principal (Super Admin) to manage which staff members can access the app and what their role is — entirely from within the app itself, without touching any code.

---

## Core Concept

Instead of hardcoding authorized emails in `firebase.ts`, we will:
1. Move access control into a Firestore collection called `staff_roles`.
2. Build a "Staff Management" admin page where the Principal can add/remove teachers and assign roles.
3. Make the login flow check the database instead of a static list.

---

## Database Structure (`staff_roles` collection)

Each document in `staff_roles` represents one staff member:

| Field       | Type    | Example                          |
|-------------|---------|----------------------------------|
| `email`     | string  | `teacher@gmail.com`              |
| `name`      | string  | `Shrinivas`                      |
| `role`      | string  | `"admin"` or `"teacher"`         |
| `addedBy`   | string  | `principal@gmail.com`            |
| `addedAt`   | timestamp | (auto)                         |

- `"admin"` role = full access (delete records, manage staff, access all data)
- `"teacher"` role = can mark attendance, add students, post notices — but cannot delete records or manage staff

---

## Parts to Build

### Part 1 — Migrate Login to Database Check
- **`src/lib/firebase.ts`**: Remove `AUTHORIZED_EMAILS` array (the hardcoded list).
- **`src/contexts/auth-context.tsx`**: After Google login, instead of checking the array, query `staff_roles` in Firestore for the user's email.
  - If found: allow login and store their `role` in auth context.
  - If not found: block login with "Access denied. Contact your principal."
- **`auth-context.tsx`**: Add a `role: "admin" | "teacher" | null` field to the auth context so any component can check permissions.

### Part 2 — New Hook: `useStaffRoles`
- **`src/hooks/use-staff-roles.ts`**: New hook to fetch the list of all staff from Firestore.
- Used only by the Staff Management page.

### Part 3 — Staff Management Page (Admin Only)
- **`src/routes/_app/staff.tsx`**: New page at `/staff`, visible only to admins in the sidebar.
- **Features:**
  - List of all staff members with their name, email, role, and "Added by" info.
  - "Add Staff" form: Admin types an email, selects a role ("Admin" or "Teacher"), and hits Save. Creates a Firestore document.
  - "Remove" button to revoke a staff member's access.
  - "Change Role" toggle to promote a Teacher to Admin or demote an Admin to Teacher.
- **Access Guard**: If a non-admin somehow navigates to `/staff`, they see a "Not Authorized" screen.

### Part 4 — Permission Checks Across the App
Using the `role` field from auth context, hide or disable destructive actions for Teacher role:
- **Delete Student button** → hidden for `role === "teacher"`.
- **Delete Notice button** → hidden for `role === "teacher"`.
- **Staff Management link in sidebar** → hidden for `role === "teacher"`.
- **Promote Students dialog** → hidden for `role === "teacher"` — Admin/Principal only. This is a bulk, irreversible action that changes the standard of every student in a class at once. It should never be accessible to a regular teacher.

### Part 5 — Seed the First Admin
Because the database is initially empty, no one can log in. We need to safely seed the first admin:
- Keep one "bootstrap" email hardcoded in `firebase.ts` (the Principal's email only).
- During login, if `staff_roles` collection is completely empty AND the user matches the bootstrap email, auto-create their admin record and allow login.
- Once the Principal is in, they add all other staff via the Staff Management page.
- The bootstrap email check is a one-time fallback and can be removed later.

---

## Safety & Compatibility
- All new code lives in new files (`staff.tsx`, `use-staff-roles.ts`) — existing routes are untouched except `auth-context.tsx`.
- Demo mode is completely unaffected — it bypasses all role checks (it already uses a separate "demo" path).
- Removing this feature is straightforward: revert `auth-context.tsx`, delete `staff.tsx`, and put back `AUTHORIZED_EMAILS`.

---

## Build Order (Step-by-Step)
1. Add `staff_roles` collection structure to Firestore (with seed data for the Principal).
2. Update `auth-context.tsx` to fetch role from database instead of checking the hardcoded array.
3. Build `use-staff-roles.ts` hook.
4. Build `/staff` management page.
5. Add sidebar link for Admin only.
6. Hide delete/destructive buttons based on role.
7. Test: Login as Admin → verify staff page is accessible. Login as Teacher → verify delete buttons are hidden and staff page is blocked.
