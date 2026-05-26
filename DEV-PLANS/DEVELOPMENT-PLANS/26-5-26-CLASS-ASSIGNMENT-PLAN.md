# 26-5-26 — Class Teacher Assignment Plan
## (Replaces the existing Substitute Coverage feature)

---

## Problem Being Solved

### Current State (Broken):
1. **All teachers see all classes.** When a teacher logs in, they see every student from every class. There is no concept of "this is MY class."
2. **Substitute Coverage page is static and useless.** It only logs a substitute's name — it never actually changes what data anyone sees. It is a dead feature.

### Goal:
- Admin assigns each class a **Main Teacher** and a **Substitute Teacher**.
- When either of those teachers logs in, they see **only their assigned class**.
- The app automatically knows who is in charge of what — no daily manual switching needed.

---

## Solution: Class Assignment System

### Simplified Data Model
A single new Firestore collection: `class_assignments`

Each document represents one class:
```
class_assignments / class_8
{
  class: "8",
  mainTeacherEmail: "teacher_a@gmail.com",
  mainTeacherName: "Ms. Anjali",
  substituteEmail: "teacher_b@gmail.com",
  substituteName: "Mr. Ravi"
}
```

There will be exactly **3 documents** in this collection — one per class (8, 9, 10). This is minimal Firebase usage.

### How Login Works After This
When any teacher logs in, the app checks `class_assignments`:
- Is their email in any `mainTeacherEmail` field? → Show them that class.
- Is their email in any `substituteEmail` field? → Show them that class.
- No match found? → Show all classes (fallback for admins or unassigned teachers).

The admin always sees everything regardless of assignments.

---

## What Gets Removed

### Files to DELETE entirely:
| File | Reason |
|------|--------|
| `src/routes/_app/substitute.tsx` | The entire old Substitute Coverage page |
| `src/hooks/use-substitute-coverage.ts` | The old data hooks for substitute coverage |

### Navigation Link to REMOVE:
- The `Substitute Coverage` sidebar link inside `src/routes/_app.tsx`

### Firestore Cleanup (optional, manual):
- The old `substitute_coverage` Firestore collection can be deleted from the Firebase Console.

---

## What Gets Built

### 1. New Hook: `use-class-assignments.ts`
Handles all reads and writes for the `class_assignments` collection:
- `useClassAssignments()` — fetches all 3 class records in realtime.
- `useSaveClassAssignment()` — admin saves/updates a class's main and substitute teacher.
- `useMyClassAssignment(email)` — given a logged-in teacher's email, returns which class they belong to (`"8"`, `"9"`, `"10"`, or `null` for admins/unassigned).

### 2. New Page: `src/routes/_app/class-assignments.tsx`
Replaces the old substitute coverage page on the same sidebar slot.

**UI Layout:**
- Page title: `"Class Teacher Assignments"`
- 3 cards — one per class (Class 8, Class 9, Class 10).
- Each card shows:
  - **Main Teacher:** Dropdown or text field showing the currently assigned teacher. Admin can change this by selecting from the existing staff list.
  - **Substitute Teacher:** Same — a second dropdown for the backup teacher.
  - A **Save** button per card.
- Admin-only page (same guard as current substitute page).

### 3. Update `auth-context.tsx`
After login, fetch the teacher's class assignment using `useMyClassAssignment()` and expose a new value:
- `assignedClass: "8" | "9" | "10" | null`
- Admins always get `assignedClass = null` (meaning they see everything).

### 4. Update all data hooks to filter by `assignedClass`
Hooks like `useStudents()` need to filter students to only the assigned class when the logged-in user is a teacher with an assignment.

Example logic inside `useStudents()`:
```
if role === "teacher" AND assignedClass !== null:
  → filter students where student.standard === assignedClass
else:
  → return all students (admin, or unassigned teacher)
```

This filtering happens **client-side** after fetching — no Firestore index changes needed.

### 5. Update Sidebar Navigation
- Remove: `Substitute Coverage` link
- Add: `Class Assignments` link (Admin only, same position)

---

## Build Order

1. **Create** `src/hooks/use-class-assignments.ts`
2. **Create** `src/routes/_app/class-assignments.tsx` (new page UI)
3. **Update** `src/contexts/auth-context.tsx` — add `assignedClass` to context
4. **Update** `src/hooks/use-students.ts` — filter students by `assignedClass`
5. **Update** `src/routes/_app.tsx` — swap sidebar links
6. **Delete** `src/routes/_app/substitute.tsx`
7. **Delete** `src/hooks/use-substitute-coverage.ts`

---

## Impact on Recruiter Mode
The recruiter mode (`isRecruiter = true`) is hardcoded as a `teacher` role. Since they have no email in `class_assignments`, `assignedClass` will be `null` for them — they will see all classes, which is the correct behavior for the sandbox.

---

## Impact on Demo Mode
Demo mode is also unaffected. The `class_assignments` collection is only checked for real logged-in staff. Demo users see everything as before.

---

## Firebase Storage Impact
3 small documents in `class_assignments` (~500 bytes total). Completely negligible.

---

## Status
**Pending — awaiting formal approval before implementation.**
