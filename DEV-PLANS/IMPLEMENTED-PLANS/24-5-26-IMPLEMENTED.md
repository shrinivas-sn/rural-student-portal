# Implemented Features — 24 May 2026

---

## F3: Absentee Alert + WhatsApp Notify

**Status:** ✅ Complete
**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/24-5-26-ABSENTEE-ALERT-PLAN.md`

### What Was Built
After the teacher finishes the face-scan attendance session for a class, the app now automatically shows a popup listing every absent student for that class. Each absent student has a one-tap WhatsApp notify button that opens WhatsApp with a pre-filled absence message for the parent.

### Files Changed
| File | Change |
|---|---|
| `src/lib/types.ts` | Added `parentPhone?: string` to the `Student` interface |
| `src/routes/_app/student.$studentId.tsx` | Added "Parent Phone (WhatsApp)" input field in the student edit form |
| `src/components/attendance/attendance-scanner.tsx` | Added class selector (8/9/10), class-filtered face scanning, "Stop & See Absentees" button, and the absentee alert Dialog with per-student WhatsApp notify buttons |

### How It Works
1. Teacher selects class (8, 9, or 10) before starting the scanner.
2. Scanner only loads face descriptors for students in that class.
3. On "Stop & See Absentees", app queries Firestore for today's absent students in that class.
4. Dialog shows absent students with green "Notify" buttons (opens WhatsApp with pre-filled message) or greyed "No phone" if no number is stored.
5. Teacher manually sends each WhatsApp message. No automation — intentional (free, no API needed).

### Notes
- Requires parent phone numbers to be filled in each student's profile for WhatsApp buttons to be active.
- Works correctly and independently for all 3 classes (8, 9, 10).
- Works in both Demo Mode and Live Mode.
- No existing attendance logic was modified.

---

## F4: Class Attendance Heatmap

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/24-5-26-ATTENDANCE-HEATMAP-PLAN.md`

### What Was Built
A colour-coded heatmap grid on the staff dashboard showing attendance patterns for the entire current month at a glance. Rows = classes (8, 9, 10), columns = each day of the month. Each cell is green (≥85%), yellow (75–84%), red (<75%), or grey (no data). Hovering shows exact counts. Clicking navigates to the attendance report for that class.

### Files Changed
| File | Change |
|---|---|
| `src/routes/_app/index.tsx` | Added `useAttendanceForMonth` calls for all 3 classes, heatmap data computation via `useMemo`, and heatmap Card section rendered below the existing main grid |

### How It Works
1. On dashboard load, fetches this month's attendance records for Class 8, 9, and 10 in parallel using the existing `useAttendanceForMonth` hook.
2. Groups records by date, computes present % per (class, day) cell.
3. Renders a full-width card at the bottom: day numbers as column headers, class names as row labels, colour-coded cells.
4. Cells are horizontally scrollable on mobile.
5. Each cell has a tooltip (title attribute) with exact detail and is a clickable link to the attendance report.

### Notes
- Zero new libraries or Firestore collections needed.
- Uses only the `useAttendanceForMonth` hook that already existed in `hooks/use-students.ts`.
- All existing dashboard cards and stat sections are untouched.
- Works in Demo Mode and Live Mode automatically.

---

## F7: School Calendar & Holiday Manager

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/24-5-26-SCHOOL-CALENDAR-PLAN.md`

### What Was Built
A complete school calendar module — admin marks holidays/events, attendance % calculations now exclude holidays, and students see upcoming events in the portal.

### Files Created
| File | Purpose |
|---|---|
| `src/hooks/use-school-calendar.ts` | Reusable calendar data layer — `useSchoolCalendar`, `useUpcomingHolidays`, `getWorkingDaysInRange`, `useSetCalendarDay`, `useDeleteCalendarDay` |
| `src/routes/_app/calendar.tsx` | Admin-only School Calendar management page |

### Files Modified
| File | Change |
|---|---|
| `src/lib/types.ts` | Added `CalendarEntry` and `CalendarDayType` types |
| `src/routes/_app.tsx` | "School Calendar" link added to sidebar — admin only |
| `src/routes/student/attendance.tsx` | Holiday-aware attendance %, grey "H" cells for holidays, updated legend |
| `src/routes/student/notices.tsx` | Fully rewritten as "Events" page with two tabs: Notices and Calendar Events |
| `src/routes/student/index.tsx` | Quick link renamed to "Events", home page cleaned up |
| `src/routes/student.tsx` | Bottom tab navigation label changed from "Notices" to "Events" |

### Key Architecture Decisions
- `school_calendar` Firestore collection is **never demo-prefixed** — real school config
- All dates stored as `yyyy-MM-dd` internally, displayed as `dd/MM/yyyy` via `formatIndianDate()`
- `getWorkingDaysInRange()` is the universal working-days utility for any future feature (academics, exams)
- Weekends automatically excluded — no need for admin to mark them

### Notes
- No new npm packages required.
- No existing attendance, PDF, or scanner logic was modified.
- Works in Demo Mode and Live Mode automatically.
