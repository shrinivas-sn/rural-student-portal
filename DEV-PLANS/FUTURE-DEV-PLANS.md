# 🔮 Future Development Plans

This document tracks features that have been discussed but deliberately postponed. These are not required for the current MVP, but may be revisited in the future if project scope or budget expands.

---

## 1. Kannada Language Support & Localization (i18n)
**Status:** Postponed
**Description:** Providing a toggle to switch the entire app interface and dynamic data (student names, addresses, etc.) between English and Kannada.

### Solid Reasons for Postponement:
1. **Dynamic Data Translation Bottleneck:** Translating static UI buttons is easy, but translating dynamic, user-entered student names and addresses is complex. 
2. **UX Friction (The Double Data Entry Problem):** The free method for dynamic translation requires teachers to type everything twice (once in an "English Name" box and once in a "Kannada Name" box). This drastically slows down the workflow and creates a bad user experience for busy staff.
3. **Cost of Automation:** Auto-translating text accurately on the fly without burdening the teacher requires enterprise Machine Translation APIs (like Google Cloud Translation), which are not free and introduce recurring server costs.
4. **Browser Natives:** Most modern smartphone browsers (like Chrome) already offer built-in page translation popups, which provide an acceptable "zero-effort" fallback for users who struggle with English, without requiring structural app changes.

---

## 2. Print-Friendly Styles (`@media print`)
**Status:** Postponed
**Description:** Adding CSS rules so that when a teacher presses `Ctrl+P` (or uses the browser's print function), the app hides the sidebar, headers, and buttons, printing only the clean data content.

### Reason for Postponement:
- The app already has robust, dedicated PDF Generation buttons for the most important printable documents (Student Profile Cards and Monthly Attendance Registers).
- Native browser printing is rarely used when dedicated, highly-formatted PDF downloads are available. It can be added later as a nice-to-have visual polish.

---

## 3. Custom Domain Routing (Staff vs Student Portals)
**Status:** Postponed
**Description:** Using two distinct URLs (e.g., `staff.school.com` and `students.school.com`) so users don't have to navigate from a shared homepage to find their specific portal.

### How to implement in the future:
1. **Option A: DNS/Proxy Level (Zero Code Change - Recommended)**
   - Host the app as is on a single server.
   - Use Cloudflare Page Rules (or equivalent CDN rules).
   - Rule 1: If URL is `staff.school.com/*`, allow traffic normally.
   - Rule 2: If URL is `students.school.com/`, automatically 301 Redirect to `students.school.com/student-login`.
2. **Option B: Application Level (Environment Variables)**
   - Deploy the exact same codebase to two different hosting projects.
   - Project 1 has `VITE_PORTAL_MODE=staff`. Project 2 has `VITE_PORTAL_MODE=student`.
   - Update `__root.tsx` or `_app.tsx` to read `import.meta.env.VITE_PORTAL_MODE`. If it's "student" and the user hits `/`, forcefully redirect them to `/student-login`.
   
### Reason for Postponement:
- The app currently relies on a single Lovable domain deployment.
- The sidebar link we added is frictionless enough for the initial MVP launch.
- Domain mapping requires actual DNS purchase and configuration, which is an IT deployment task rather than a codebase feature.

---
---

# 🚀 Section II — Feature Roadmap (Build When Ready)

> These features were researched and planned based on real-world school needs, market gaps, and portfolio impact. Each feature fits within the existing tech stack (React 19, TanStack Router, Firebase Firestore, face-api.js, Cloudinary, jspdf, TanStack Query, Tailwind v4). **None require a new backend or break the demo/live architecture.**

---

## GROUP A — Teacher Features

---

### F1. Late Arrival Tracking
**Status:** Pending ⏳
**Effort:** Low | **Impact:** High
**What:** Add a 3rd attendance status — `"Late"` — for students who arrive after a configurable time threshold (e.g., 10 min from session start).

**How to build:**
- `lib/types.ts` → Add `"Late"` to `AttendanceRecord.status` union type.
- `attendance.$classId.tsx` → Record `sessionStartTime` when page opens. On face match, if `now - sessionStartTime > LATE_THRESHOLD`, write `status: "Late"`.
- `components/students/attendance-history.tsx` → Add yellow colour for Late cells.
- `lib/pdf-monthly.ts` → Add `L` column alongside `P` and `A`.
- **No new library needed.**

---

### F2. Attendance Streak
**Status:** Pending ⏳
**Effort:** Low | **Impact:** Medium
**What:** Show "🔥 14-day streak" badge per student — consecutive school days present without an absence.

**How to build:**
- Create utility `calculateStreak(records[])` → sort by date desc, count consecutive Present/Late until first Absent.
- Show on: student profile page (staff), student portal dashboard, class list view.
- Exclude weekends/holidays (uses school calendar data from F7 if available).
- **No new library needed.** Pure date/array logic.

---

### F3. Absentee Alert + WhatsApp Notify
**Status:** Implemented ✅
**Effort:** Low | **Impact:** High
**What:** After attendance session ends, a popup shows "5 students absent today" with one-tap WhatsApp buttons to notify each parent.

**How to build:**
- `lib/types.ts` → Add `parentPhone?: string` to `Student` type.
- `student.$studentId.tsx` → Add parent phone input field in edit form.
- `attendance.$classId.tsx` → After save, query who is absent/no-record. Show `Dialog` with absent list.
- WhatsApp link: `https://wa.me/91<phone>?text=<encoded_message>` — no API, no library.
- Bonus: "Chronic Absentees" section for students missing 3+ of last 7 days.

---

### F4. Class Attendance Heatmap
**Status:** Implemented ✅
**Effort:** Medium | **Impact:** High
**What:** Dashboard visual — rows = classes, columns = days of month, cells coloured by attendance %. Principal spots patterns in 10 seconds.

**How to build:**
- `routes/_app/index.tsx` → Query attendance for current month, group by (class, date), calculate % per cell.
- Render as pure CSS/Tailwind grid — each cell is a `div` with bg-color from % thresholds (green >85%, yellow 75-85%, red <75%).
- Tooltip on hover/tap: "Class 9 — 12 May — 72% (18/25)".
- Click cell → navigate to that class's attendance detail.
- **No charting library needed.**

---

## GROUP B — Principal Features

---

### F5. Student At-Risk Flag (75% Threshold)
**Status:** Pending ⏳
**Effort:** Medium | **Impact:** Very High
**What:** Auto-flag students below 75% attendance in the last 30 days. Show on dashboard with "days needed to recover" calculation.

**How to build:**
- Create `hooks/use-at-risk-students.ts` → Query last 30 days attendance per student, calculate %, filter below threshold.
- "Days to Recover" math: if at 60% with 10 days left, how many of those 10 must be Present to reach 75%.
- Dashboard card: "⚠️ 4 students at risk" → collapsible list with name, class, %, recovery plan.
- Optional "Notify Parent" WhatsApp button per student (reuses F3 logic).
- **No new library needed.**

---

### F6. Simple Marks / Test Score Entry
**Status:** Pending ⏳
**Effort:** High | **Impact:** Very High
**What:** Teachers enter test scores (Unit Test 1 — Maths — marks out of X) per student. Parents see scores in portal. **The #1 feature for going commercial.**

**How to build:**
- **Firestore:** New collection `marks` (+ `demo_marks`). Doc: `{ testId, className, subject, testName, totalMarks, date, scores: { [studentId]: number } }`.
- `lib/types.ts` → Add `TestRecord` and `StudentScore` types.
- New route `routes/_app/marks.$classId.tsx` → Bulk-entry grid (reuse `bulk-edit` spreadsheet pattern).
- `hooks/use-marks.ts` → CRUD hooks following `use-students.ts` pattern, respecting `isDemoMode`.
- **Student portal:** New route `routes/student/results.tsx` → add to bottom nav.
- **PDF:** New `lib/pdf-progress-report.ts` using existing jspdf setup.

---

### F7. School Calendar / Holiday Manager
**Status:** Implemented ✅
**Effort:** Medium | **Impact:** High
**What:** Admin defines holidays/working days. Attendance % calculations automatically exclude holidays. Fixes the quiet bug where holidays count as absences.

**How to build:**
- **Firestore:** New collection `school_calendar`. Doc: `{ date: "yyyy-MM-dd", type: "holiday" | "exam" | "normal", label: string }`.
- New route `routes/_app/calendar.tsx` → Admin-only. Monthly grid, click date to toggle type.
- `hooks/use-calendar.ts` → Simple CRUD.
- **Critical change:** In ALL attendance % calculations (`use-student-data.ts`, `use-students.ts`, dashboard), exclude holiday dates from the denominator.
- Student portal: Grey out holiday cells on attendance calendar, show upcoming holidays widget.

---

## GROUP C — Parent & Student Features

---

### F8. WhatsApp-Shareable Attendance Report Card (PNG)
**Status:** Implemented ✅
**Effort:** Low | **Impact:** High
**What:** Parent taps "Share Report" → gets a clean PNG image of their child's monthly attendance, designed for WhatsApp sharing.

**How to build:**
- Add `html2canvas` library (`bun add html2canvas`).
- `routes/student/attendance.tsx` → Create a hidden `div` with the report card layout (school name, student, class, %, mini calendar).
- On button click: `html2canvas(div)` → blob → `navigator.share({ files: [file] })` (Web Share API).
- Fallback: if Web Share API not supported → trigger PNG download.
- Guard with `typeof window` checks (SSR safety).

---

### F9. Motivational Student Dashboard Redesign
**Status:** Implemented ✅
**Effort:** Low | **Impact:** Medium
**What:** Replace the plain % number with a circular progress ring, streak badge, class average comparison bar, and contextual motivational message.

**How to build:**
- `routes/student/index.tsx` → Redesign layout. All data already exists in hooks.
- Circular ring: pure SVG `<circle>` with `stroke-dashoffset` from %. No charting library.
- Streak badge: reuse F2's `calculateStreak()` utility.
- Class average: query all same-class students' attendance, compute mean. Show anonymous bar comparison.
- Contextual message: simple if/else on % (>85% = "Great!", 75-85% = "Good, keep going", <75% = "You need to attend more").

---

### F10. Offline Attendance — UI Polish
**Status:** Implemented ✅
**Effort:** Low | **Impact:** High
**What:** Show clear feedback when offline ("Saved locally") and auto-sync toast when back online ("23 records synced").

**How to build:**
- **Already 80% done** — Firestore's `enableIndexedDbPersistence` already queues writes offline.
- Use existing `use-is-online.ts` hook → show a banner "You are offline — attendance saved locally" on the attendance page.
- On reconnect: show toast "Attendance synced ✓".
- Conflict handling: Firestore's "last write wins" is acceptable for attendance.
- **Mostly UI banner/toast work, no new architecture.**

---

## GROUP D — Smart / AI Features

---

### F11. AI Monthly Attendance Insights
**Effort:** Medium | **Impact:** Medium
**What:** Principal clicks "AI Insight" on Reports page → gets 3-5 plain-English bullet points about attendance patterns from the last 30 days.

**How to build:**
- Create `lib/ai-insights.ts` → Aggregate last 30 days attendance data into a structured JSON summary.
- Call Gemini 1.5 Flash API (free tier: 15 req/min — more than enough for 1 school generating 1 insight/month).
- Prompt: "Here is last month's data: [JSON]. Provide 3-5 actionable insights for a school principal. Under 100 words."
- Show result in a shadcn Card on `routes/_app/reports.tsx`.
- **No new UI library needed.** Standard `fetch()` call.

---

### F12. Substitute Teacher Coverage Log
**Status:** Implemented ✅ (Basic Logging only; Scanner access postponed to Phase 2)
**Effort:** Medium | **Impact:** Medium
**What:** Admin assigns a substitute teacher to cover a class for a specific date. That teacher can mark attendance for that class that day. Auto-expires after the date.

**How to build:**
- **Firestore:** New collection `coverage_assignments`: `{ substituteTeacherEmail, classId, date: "yyyy-MM-dd", assignedBy, createdAt }`.
- `hooks/use-staff-roles.ts` → Query coverage where `date == today` and `email == currentUser`.
- `attendance.index.tsx` → Merge regular classes + today's coverage assignments. Show "Covering Today" badge.
- `routes/_app/staff.tsx` → Add "Assign Coverage" section: select teacher, class, date.
- Records auto-expire — filter by `date >= today`.

---

### F13. Targeted Notices by Class
**Status:** Implemented ✅
**Effort:** Low | **Impact:** Medium
**What:** Teacher chooses audience when posting a notice — All, Class 8, Class 9, Class 10, or a combination. Students only see notices relevant to their class.

**How to build:**
- `lib/types.ts` → Add `targetClasses: ("8" | "9" | "10" | "all")[]` and `category: "general" | "exam" | "event" | "urgent"` to Notice type.
- `routes/_app/notices.tsx` → Add multi-select for target classes + category dropdown in creation form.
- `hooks/use-student-data.ts` → Filter student portal notices: `where("targetClasses", "array-contains-any", [student.standard, "all"])`.
- Student portal: Show category badge using existing `StatusBadge` component.

---

### F14. Bulk WhatsApp Message to Parents
**Status:** Postponed ⏸️ (Needs manual tapping per student, kept for future)
**Effort:** Low | **Impact:** High
**What:** Teacher selects a class, types one message with `{studentName}` placeholder → app generates personalized WhatsApp links for every parent. One tap per parent to send.

**How to build:**
- Requires `parentPhone` on Student type (shared with F3).
- `routes/_app/class.$classId.tsx` → Add "Message Parents" button → opens Dialog with message composer.
- App renders a list: one row per student with "Send" button → opens `https://wa.me/91<phone>?text=<encoded_personalized_message>`.
- Students without `parentPhone` → greyed out row with "Add phone" link.
- **Zero external library needed.**

---

### F15. PWA Push Notifications (Web Push)
**Status:** Postponed ⏸️
**Effort:** Medium | **Impact:** High
**What:** Instantly notify students/parents of new notice board updates using the browser's native Web Push API without paid SMS gateway dependencies.

**How to build:**
- Create standard Service Worker `public/sw.js` with `push` & `notificationclick` event listeners (skip caching to prevent hydration/offline conflicts).
- Exclude SW registration in Lovable editor iframes (`window.self !== window.top`) or preview hostnames (`id-preview--*`).
- Store subscriptions in `push_subscriptions` Firestore collection grouped by `getCollectionName` for Sandbox safety.
- Write a secure TanStack Start Server Function `sendPushNotification` that signs payload with VAPID Private Key on the server using Web Crypto (no heavy Node-only packages).
- Add opt-in prompt banner in the Student/Staff portals.
- Trigger push notifications asynchronously in `useAddNotice` mutation.

---

## Build Priority Reference

### For Portfolio Impact (demos & interviews):
1. F5 (At-Risk Flag) → F4 (Heatmap) → F8 (WhatsApp Share) → F11 (AI Insights)

### For Real School Value (daily teacher use):
1. F3 (Absentee Alert) → F7 (Calendar) → F14 (Bulk WhatsApp) → F5 (At-Risk Flag)

### For Going Commercial (private schools willing to pay):
1. F6 (Marks Entry) → F7 (Calendar) → F5 (At-Risk) → F13 (Targeted Notices)

---

## Class Teacher Assignment + Enhanced Substitute Coverage

**Status:** Future — depends on Class Teacher Assignment being built first.

### Context
Currently, F12 (Substitute Coverage) is a simple log — it records who covered a class on a given day but doesn't connect to any teacher profile or grant any app access.

### Two-Phase Future Plan

**Phase 1 — Class Teacher Assignment**
- Each class (8, 9, 10) gets an assigned "Class Teacher" from the staff list.
- Admin can set and change the assigned teacher per class from the Staff Management page.
- Stored in Firestore — e.g. `class_assignments` collection: `{ class: "8", teacherUid: "...", teacherName: "..." }`.

**Phase 2 — Enhanced Substitute Coverage (builds on Phase 1)**
- Once a class has an assigned teacher, the Substitute Coverage page can show *who the regular teacher is* and *who replaced them*.
- The substitute can optionally be granted **temporary access** to that class's attendance scanner for that day only.
- The dashboard can show a clear visual: "Class 9 — Regular: Mr. Patil | Today: Mr. Raju (Substitute)".

### Why This Order Matters
Phase 1 must come first — without knowing who the regular class teacher is, the substitute record has no "replacement for" context. Once class assignments exist, the substitute feature becomes much more powerful and meaningful.
