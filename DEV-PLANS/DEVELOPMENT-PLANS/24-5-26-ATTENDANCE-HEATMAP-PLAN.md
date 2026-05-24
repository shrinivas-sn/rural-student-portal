# F4: Class Attendance Heatmap — Implementation Plan
**Date:** 24 May 2026
**Feature Code:** F4
**Effort:** Medium | **Impact:** High

---

## What We Are Building

A visual heatmap on the staff dashboard that shows attendance patterns at a glance — without opening any report or downloading a PDF. It is a grid where each row is a class (8, 9, 10) and each column is a day of the current month. Each cell is colour-coded based on the attendance percentage for that class on that day.

The principal can look at it in 10 seconds and say: *"Class 9 has low attendance every Monday this month."*

---

## User Journey (Step by Step)

1. Principal or Teacher opens the staff dashboard (home page `/`).
2. Below the existing stat cards, a new section appears: **"Attendance Overview — This Month"**.
3. The heatmap grid is rendered — rows for Class 8, Class 9, Class 10; columns for each day (1st to today's date) of the current month.
4. Each cell shows a colour:
   - 🟢 **Green** — above 85% attendance
   - 🟡 **Yellow** — between 75% and 85%
   - 🔴 **Red** — below 75%
   - ⬜ **Empty/Grey** — no attendance was taken on that day (weekend or no record)
5. Hovering or tapping a cell shows a small tooltip: *"Class 9 — 12 May — 72% (18/25 students)"*
6. Clicking a cell navigates directly to the attendance report for that class on that date.

---

## What Needs to Be Built

### Step 1 — Data Fetching
- In `routes/_app/index.tsx` (the dashboard), fetch all attendance records for the current month across all classes.
- We already have `useAttendanceForMonth(classId, month)` in `hooks/use-students.ts`. We call it 3 times — once for each class (8, 9, 10) — and combine the results.
- We also need the student count per class — already available from `useStudents()` which is already called on the dashboard.

### Step 2 — Data Processing
- For each (class, date) combination, calculate:
  - `presentCount` = number of records with `status: "Present"` for that class on that date
  - `totalStudents` = number of students in that class
  - `percentage` = `(presentCount / totalStudents) * 100`
- Group the data into a map: `{ [classId]: { [date]: { presentCount, totalStudents, percentage } } }`
- Only include dates from the 1st of the current month up to today.

### Step 3 — Render the Heatmap Grid
- Add a new section below the stat cards in `routes/_app/index.tsx`.
- Use a pure CSS/Tailwind grid — **no charting library needed**.
- Layout:
  - First column: class label ("Class 8", "Class 9", "Class 10")
  - Remaining columns: one per day of the month (1 to today)
  - Each cell: a small `div` with a background colour based on the percentage threshold
- On mobile: cells are smaller but the grid scrolls horizontally if the month is long.

### Step 4 — Tooltip on Hover/Tap
- Use a simple `title` attribute on each cell for desktop hover tooltips (zero extra library).
- The tooltip text: `"Class 9 — 12 May 2026 — 72% (18/25)"`

### Step 5 — Click to Navigate
- Each cell is wrapped in a `Link` from TanStack Router.
- Clicking navigates to `attendance/$classId` (the existing attendance report page) — it already accepts a class ID and has a date picker.
- We pass the date as a search param or let the teacher select it on that page.

---

## Files to Touch

| File | Change |
|---|---|
| `routes/_app/index.tsx` | Add heatmap section below stat cards. Call `useAttendanceForMonth` for classes 8, 9, 10. Add data processing logic and heatmap grid render. |
| `hooks/use-students.ts` | No changes needed — `useAttendanceForMonth` already exists and works. |

> Only **1 source file** needs to change for the core feature. Everything else already exists.

---

## Colour Logic

```
percentage >= 85%  →  Green  (bg-green-100 / text-green-800)
percentage >= 75%  →  Yellow (bg-yellow-100 / text-yellow-800)
percentage >= 1%   →  Red    (bg-red-100 / text-red-800)
percentage == 0    →  Grey   (bg-muted / no attendance recorded)
```

---

## What We Are NOT Building

- **No month switcher** — heatmap always shows the current month only. Historical view can be a future enhancement.
- **No export of the heatmap** — the existing PDF download in the Reports page already covers this.
- **No per-student drill-down from the cell** — clicking goes to the class report page, not individual students. That detail is already on the existing page.
- **No charting library** — pure CSS grid only. Keeps the bundle size unchanged.

---

## Dependencies

- No new npm/bun packages required.
- No new Firestore collections required.
- `useAttendanceForMonth` hook already exists and is tested.
- `useStudents` already provides the student count per class.

---

## Demo Mode Behaviour

- In Demo Mode, `useStudents` and `useAttendanceForMonth` both use `demo_*` collections automatically (via `isDemoMode` from `useAuth()`). The heatmap will show demo data in demo mode — no special handling needed.

---

## Definition of Done

- [ ] Heatmap section appears on the staff dashboard below the existing stat cards.
- [ ] Grid correctly shows Class 8, Class 9, Class 10 as rows.
- [ ] Columns show every day from 1st of current month to today.
- [ ] Each cell is correctly colour-coded (green/yellow/red/grey) based on attendance %.
- [ ] Tooltip on hover shows class, date, percentage, and counts.
- [ ] Clicking a cell navigates to the attendance report for that class.
- [ ] Grid is scrollable on mobile without breaking the layout.
- [ ] Works in both Demo Mode and Live Mode.
- [ ] No existing dashboard stat cards or other sections are broken.
