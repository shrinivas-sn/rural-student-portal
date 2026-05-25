# F8: WhatsApp Attendance Shareable Card — Implementation Plan
**Date:** 25 May 2026
**Feature Code:** F8
**Effort:** Low | **Impact:** High

---

## What We Are Building

A one-tap "Share Attendance Card" button in the student portal that generates a clean, professional attendance summary card. The card is designed to be screenshot-friendly and includes a WhatsApp deep link to send a formatted emoji-rich text summary to a parent instantly — no API, no cost.

---

## User Journey (Step by Step)

### Student / Staff Side
1. Teacher or student opens any student's detail page in the **Student Portal** (`/student/...`).
2. They see a new **"📤 Share Attendance"** button on the attendance view page.
3. Tapping the button opens a **Modal/Dialog** containing:
   - A styled, compact **Attendance Card** showing the student's:
     - Name, Class, Roll Number
     - Current month's attendance percentage (with colour-coded status badge)
     - Days Present / Days Absent / Holidays / Total Working Days
     - A visual progress bar (simple CSS bar, no external library)
     - School name: *GHS Kotabagi*
     - Month and Year label (e.g., "May 2026")
4. Inside the modal, two action buttons are shown:
   - 📱 **"Send to Parent on WhatsApp"** → opens WhatsApp deep link with formatted text.
   - 📋 **"Copy Summary Text"** → copies the same formatted text to clipboard.
5. A small toast notification confirms the copy action.

### WhatsApp Message Format (Pre-filled Text)
```
📊 *Attendance Report — GHS Kotabagi*

👤 *Student:* Rajesh Kumar
🏫 *Class:* 8  |  📋 *Roll No:* 12
📅 *Month:* May 2026

✅ *Present:* 18 days
❌ *Absent:* 3 days
🎌 *Holidays:* 2 days
📆 *Working Days:* 21 days
📈 *Attendance:* 85.7% 🟢

_Shared via GHS Kotabagi Student Portal_
```

> Status emoji key: 🟢 ≥85% (Excellent), 🟡 75–84% (Needs Attention), 🔴 <75% (Critical)

---

## What Needs to Be Built

### Step 1 — Reusable Attendance Card Component
- Create `src/components/student/attendance-card.tsx`.
- Pure presentational component — receives data as props, renders the styled card.
- **Props it accepts:**
  ```ts
  interface AttendanceCardProps {
    studentName: string;
    studentClass: string;
    rollNumber?: string;
    month: string;          // "May 2026" (display format)
    totalWorkingDays: number;
    presentDays: number;
    absentDays: number;
    holidayDays: number;
    percentage: number;
  }
  ```
- Self-contained — no hooks, no Firestore calls. Just props → UI.
- Styled cleanly with inline styles or scoped CSS so it looks great as a screenshot.
- This component is **reusable** for any future feature (academics dashboards, report PDF, etc.).

### Step 2 — Attendance Data Computation Helper
- Create a pure utility function `buildAttendanceCardData(records, holidays, students, studentId, month)` in `src/lib/attendance-utils.ts`.
- Takes raw `AttendanceRecord[]` from `useAttendanceForMonth`, holiday list from `useSchoolCalendar`, and a student ID.
- Returns the `AttendanceCardProps` data shape.
- **Reusable** across the student portal, staff dashboard, future PDF generation, etc.
- No hooks used — pure function, easily testable.

### Step 3 — Share Attendance Modal
- Create `src/components/student/share-attendance-modal.tsx`.
- Wraps the `AttendanceCard` component inside a `Dialog`.
- Handles:
  - Building the WhatsApp `wa.me` deep link URL with the pre-filled message.
  - "Copy to Clipboard" action with a short toast feedback ("Copied! ✓").
- Accepts `studentId`, `month` as props; fetches data internally using existing hooks (`useAttendanceForMonth`, `useSchoolCalendar`).

### Step 4 — Wire Up to Student Attendance Page
- In `src/routes/student/attendance.tsx`, add a "📤 Share Attendance" button near the top of the attendance view.
- Button opens the `ShareAttendanceModal`.
- The current month is pre-selected by default; no month selector needed initially.

---

## Files to Create

| File | Purpose |
|---|---|
| `src/components/student/attendance-card.tsx` | Reusable pure presentational card component |
| `src/components/student/share-attendance-modal.tsx` | Modal wrapping the card + WhatsApp and copy actions |
| `src/lib/attendance-utils.ts` | Pure data computation helper (reusable utility) |

## Files to Modify

| File | Change |
|---|---|
| `src/routes/student/attendance.tsx` | Add "📤 Share Attendance" button that opens the modal |

---

## Reusability Design (Why This Architecture)

| Component / Utility | Who Can Reuse It |
|---|---|
| `AttendanceCard` | Future: PDF export, admin dashboard card, academics module |
| `buildAttendanceCardData()` | Future: bulk WhatsApp (F14), AI insights (F11), report PDF |
| `ShareAttendanceModal` | Future: can be opened from teacher dashboard or absentee alert |

This separation means we never duplicate attendance calculation logic. One utility, used everywhere.

---

## What We Are NOT Building (Deliberately Kept Out)

- **No image/PNG generation** — screenshots are simpler and free. No `html2canvas` or `dom-to-image` libraries added.
- **No backend or paid API** — Pure `wa.me` deep link, zero cost.
- **No month selector in V1** — Always shows the current month. Can be added as V2 enhancement.
- **No sending history log** — Out of scope for now.
- **No automated message dispatch** — Teacher/parent always taps "Send" manually in WhatsApp (DPDP-safe).

---

## Dependencies

- `useAttendanceForMonth` hook (already exists in `hooks/use-students.ts`) — no changes needed.
- `useSchoolCalendar` hook (already exists in `hooks/use-school-calendar.ts`) — no changes needed.
- `getWorkingDaysInRange()` utility (already exists in `hooks/use-school-calendar.ts`) — used to compute working days.
- `formatIndianDate()` from `lib/date-format.ts` — for any displayed dates.
- No new npm packages required.
- No new Firestore collections required.

---

## Demo Mode Behaviour

- Works automatically in Demo Mode using `demo_attendance` and `demo_students` collections.
- Calendar holidays fetched from `school_calendar` (never demo-prefixed) — same as all other features.
- WhatsApp and copy buttons are always visible and functional regardless of mode.

---

## Definition of Done

- [ ] `AttendanceCard` component renders cleanly with all attendance stats and correct status badge colour.
- [ ] `buildAttendanceCardData()` correctly computes present / absent / holiday / working-day counts.
- [ ] Modal opens from the student attendance page with a single tap.
- [ ] "Send to Parent on WhatsApp" button builds a correct `wa.me` link with the pre-filled formatted message.
- [ ] "Copy Summary Text" button copies the text and shows a toast confirmation.
- [ ] Status badge is 🟢 for ≥85%, 🟡 for 75–84%, 🔴 for below 75%.
- [ ] No existing attendance, scanner, or portal logic is broken.
- [ ] Feature works correctly in both Demo Mode and Live Mode.
