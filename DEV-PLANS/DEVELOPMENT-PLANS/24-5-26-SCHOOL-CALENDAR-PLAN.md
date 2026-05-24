# F7: School Calendar & Holiday Manager — Implementation Plan
**Date:** 24 May 2026
**Feature Code:** F7
**Effort:** Medium | **Impact:** High

---

## What We Are Building

A school-wide calendar system that:
1. Lets the admin mark specific dates as holidays or special days.
2. Makes attendance % calculations accurate by excluding non-school days from the denominator.
3. Exposes a reusable data layer that **any future feature** (academics, exams, timetables) can use to know "is this a school day?" without coupling to attendance logic.

---

## Why This Needs a Dedicated Architecture

Right now all attendance % calculations treat every calendar day as a school day. This is a data accuracy bug. More importantly, if we just patch this inside attendance hooks, future features (marks, exams, academic calendar) would have no way to know the school schedule.

The correct approach is to build a **standalone calendar module** — its own Firestore collection, its own hook, its own admin UI — that the rest of the app imports as a service. Attendance is just the first consumer. Academics will be the second.

---

## Firestore Collection Design

**Collection name:** `school_calendar`

**⚠️ NEVER demo-prefixed.** Like `staff_roles`, this is real school configuration data — not test data. Holidays apply regardless of whether a staff member is in demo mode.

**Document ID:** The date itself in `yyyy-MM-dd` format.
> Using the date as the document ID makes lookups O(1) — just `doc(db, "school_calendar", "2026-05-24")`. No queries needed to check a single date. Also naturally prevents duplicate entries.

**Document Shape:**
```
{
  date: "yyyy-MM-dd",      // same as doc ID — redundant but useful for queries
  type: "holiday" | "exam_day" | "event" | "half_day",
  label: string,           // "Diwali", "Annual Sports Day", "Parent-Teacher Meeting"
  createdBy: string,       // admin email
  createdAt: serverTimestamp
}
```

**Why these types:**
- `holiday` — school is fully closed. Excluded from attendance denominator.
- `exam_day` — school is open but no regular attendance scan needed. Can be marked differently in future academic features.
- `event` — school open, normal attendance, but flagged as special (useful for academic calendar).
- `half_day` — school open but shorter. Attendance denominator counts this as 0.5 (or 1, configurable).

---

## The Reusable Hook Layer

**File:** `hooks/use-school-calendar.ts`

This is the single source of truth for calendar data across the entire app. All other features import from here — they never query `school_calendar` directly.

### Exported Functions

```
useSchoolCalendar(month: string)
```
- Subscribes in realtime to all calendar entries for a given month (`yyyy-MM`).
- Returns: `CalendarEntry[]`
- Used by: Admin calendar page, Student portal attendance calendar (for grey cells).

```
useWorkingDaysInRange(startDate: string, endDate: string): string[]
```
- The most important utility. Returns an array of `yyyy-MM-dd` strings that are working (non-holiday) school days between two dates.
- Internally fetches calendar entries for the date range and excludes `type: "holiday"` and `type: "half_day"` (configurable).
- Used by: Attendance % calculations everywhere. Future academic features for calculating working days in a term.

```
useIsSchoolDay(date: string): boolean
```
- Returns `true` if the given date has no holiday entry.
- Used by: Quick checks in UI to show/hide attendance actions.

```
useSetCalendarDay()
```
- Mutation. Admin sets or updates a date's type and label.
- Writes to `school_calendar/{date}`.

```
useDeleteCalendarDay()
```
- Mutation. Admin removes a calendar entry (sets it back to a normal working day).

---

## How Attendance % Calculations Change

### Current (broken) logic:
```
% = presentDays / totalCalendarDays
```
Total calendar days includes weekends and holidays — this is wrong.

### New correct logic:
```
% = presentDays / workingDaysInRange(monthStart, today)
```
`workingDaysInRange` returns only actual school days — excludes holidays, automatically excludes weekends (Saturday/Sunday), and uses the school calendar collection.

### Where to update:
1. **`hooks/use-student-data.ts`** — student portal attendance % (the hook that feeds the student dashboard ring).
2. **`hooks/use-students.ts`** — any staff-side attendance % helpers.
3. **`routes/_app/index.tsx`** — dashboard attendance rate cards.
4. **`routes/student/index.tsx`** — student portal dashboard % display.
5. **`routes/student/attendance.tsx`** — student attendance calendar.

> **Critical rule:** Only `useWorkingDaysInRange` from `hooks/use-school-calendar.ts` should be used for the denominator. Never hardcode "days since month start" again anywhere.

---

## Admin UI

**New Route:** `routes/_app/calendar.tsx` — Admin-only page.

### Layout:
- A monthly calendar grid (7 columns × ~5 rows — pure CSS, no library).
- Each day cell shows the day number and, if marked, a coloured dot with the holiday label.
- Clicking a normal day → opens a small popover/dialog: "Mark this day as?" → type selector + label input → Save.
- Clicking a marked day → shows its label + an option to remove the marking.
- A "Upcoming Holidays" list below the calendar showing the next 5 marked dates.

### Access Control:
- Page is only visible and accessible to `role === "admin"`.
- Teacher-role users do not see this page in the sidebar.

### Sidebar Entry:
- Add "School Calendar" link to the staff sidebar under the Settings/Admin section.

---

## Student Portal Updates

### Attendance Calendar (`routes/student/attendance.tsx`):
- Holiday dates show as **grey cells** with the holiday label as a tooltip.
- The % shown updates to use `workingDaysInRange` so it's accurate.

### Student Dashboard (`routes/student/index.tsx`):
- Add a small "Upcoming Holidays" widget showing the next 2–3 holidays from the calendar.
- Students can see "No school on 2 June — Bakrid" without needing to check the notice board.

---

## Files to Create

| File | Purpose |
|---|---|
| `hooks/use-school-calendar.ts` | All calendar data hooks and utilities — the reusable core |
| `routes/_app/calendar.tsx` | Admin-only calendar management page |
| `lib/types.ts` | Add `CalendarEntry` type |

## Files to Modify

| File | Change |
|---|---|
| `hooks/use-student-data.ts` | Use `useWorkingDaysInRange` for attendance % denominator |
| `routes/student/attendance.tsx` | Grey cells for holidays, updated % |
| `routes/student/index.tsx` | Updated % + upcoming holidays widget |
| `routes/_app/index.tsx` | Updated attendance rate using working days |
| `_app.tsx` (sidebar) | Add "School Calendar" link — admin only |

---

## What We Are NOT Building

- **No per-class holidays** — all holidays apply school-wide. Class-specific holidays are a future academic feature (exam schedule).
- **No recurring holidays** — admin marks each date manually. Auto-populating national holidays is a future enhancement.
- **No year-long academic calendar view** — just the current month + upcoming list. Full academic year view is part of the future academics module.
- **No teacher-level access to mark holidays** — admin only.

---

## Scaling & Future Use

This module is designed so that future features can plug in with zero changes to `hooks/use-school-calendar.ts`:

| Future Feature | What It Uses From This Module |
|---|---|
| Academics / Marks | `useWorkingDaysInRange` for calculating term working days |
| Exam Schedule | `exam_day` type already in the schema |
| Timetable | `useIsSchoolDay` to know if a day should show a timetable |
| Reports (future) | Calendar data to annotate PDF reports with holidays |
| AI Insights (F11) | Calendar data to give the AI context on how many working days there were |

---

## Definition of Done

- [ ] `school_calendar` Firestore collection exists with correct document shape.
- [ ] `hooks/use-school-calendar.ts` exports all 5 functions listed above.
- [ ] Admin can mark/unmark dates on the calendar page.
- [ ] Attendance % in student portal uses `useWorkingDaysInRange` — no longer counts holidays.
- [ ] Attendance % in staff dashboard uses `useWorkingDaysInRange`.
- [ ] Student portal attendance calendar shows grey cells for holidays.
- [ ] Student dashboard shows upcoming holidays widget.
- [ ] "School Calendar" link appears in sidebar for admin only.
- [ ] `school_calendar` is never demo-prefixed — it always reads/writes the real collection.
- [ ] No existing feature breaks — demo mode still works, student portal still works, face scanner still works.
