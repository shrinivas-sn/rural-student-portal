# ✏️ Bulk Student Edit Mode — Plan
**Feature:** Spreadsheet-style inline editing for an entire class at once
**Date Planned:** 22 May 2026
**Goal:** Allow Admin/Teacher to edit multiple student records simultaneously without opening individual profiles.

---

## The Problem It Solves

Currently, updating 30 students requires 30 separate profile page visits.
Bulk Edit reduces that to one single screen — a table where you click a cell, type the value, and save everything in one click.

**Real-world scenarios at GHS Kotabagi:**
- Assigning roll numbers to an entire class at the start of a new academic year
- Correcting parent phone numbers after a mass update request
- Fixing incorrect gender or class assignments for a batch of students
- Adding a new custom field value to multiple students at once

---

## What It Will Look Like

A new page at `/class/:classId/bulk-edit` that shows all students in a class as an **editable table**:

| Roll No. | Name | Father's Name | Mother's Name | Phone | Gender |
|----------|------|---------------|---------------|-------|--------|
| 01 | Rahul | Suresh | Meena | 98765... | Male |
| 02 | Priya | Ramesh | Geetha | 97654... | Female |

- Each cell is **clickable to edit** (inline input appears on click)
- Changed cells are **highlighted in yellow** so you can see what has been modified
- A **"Save All Changes"** button at the top saves everything to Firestore in one batch write
- A **"Discard"** button cancels all pending changes and reverts to original data
- A **"Search / Filter"** bar to quickly find a specific student in large classes
- **Confirmation dialog** before saving ("You are about to update X students. Continue?")

---

## Parts to Build

### Part 1 — Route
- New route: `src/routes/_app/class.$classId.bulk-edit.tsx`
- Accessible via a "Bulk Edit" button on the existing Class page (`/class/:classId`)

### Part 2 — State Management
- Load all students for the class from the existing `useStudents()` hook
- Keep a local `edits` map (only stores what has changed, not the full record)
- Compute a `dirtyCount` (number of students with unsaved changes)

### Part 3 — Editable Table UI
- Render each student as a table row
- Each editable cell uses a simple `input` that becomes active on click
- Cells with pending changes get a subtle yellow/amber highlight
- Columns: Roll No., Name, Father's Name, Mother's Name, Phone, Gender (standard is fixed — use Promote for that)

### Part 4 — Batch Save to Firestore
- On "Save All Changes", iterate over the `edits` map and call `updateDoc` for each modified student
- Use `Promise.all()` to run all writes in parallel for speed
- Show a progress toast while saving ("Saving 5 students...")
- Show a success toast after completion

### Part 5 — Navigation Guard
- If the teacher tries to leave the page with unsaved edits, show a "You have unsaved changes. Leave anyway?" confirmation

### Part 6 — Access Control
- Both Admin and Teacher can use Bulk Edit (editing is fine for both)
- Only Admin can delete via individual profile — Bulk Edit has no delete functionality

---

## Safety Notes
- Bulk Edit uses the same `updateDoc` from Firestore that individual profiles use — no new database logic needed
- `getCollectionName()` is used automatically via `useStudents()` — demo data stays separate
- Removing this feature is simple: delete the route file and remove the "Bulk Edit" button from the class page

---

## Build Order (Step-by-Step)
1. Add "Bulk Edit" button to the existing class page.
2. Create the route and basic table layout.
3. Implement inline cell editing with local state.
4. Add yellow highlight for changed cells + dirty count in header.
5. Implement batch save with `Promise.all()` and progress feedback.
6. Add navigation guard for unsaved changes.
7. Test with all 3 classes (8, 9, 10).
