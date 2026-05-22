# 📋 Daily Teacher Features — Implementation Plan
**Date:** 22 May 2026
**App:** Rural Student Portal (GHS Kotabagi)
**Goal:** Build the 4 features teachers need most for daily use — without breaking any existing logic

---

> [!IMPORTANT]
> All 4 features are additive. They don't modify any existing hooks, Firestore collections, or route logic. Each can be removed independently.

---

## Feature 1 — Notice Board (New Page)

### What it does
Teachers post school announcements. Notices appear in a card list, newest first. Pinned notices always stay at the top.

### New files to create
| File | Purpose |
|---|---|
| `src/routes/_app/notices.tsx` | New page at `/notices` |
| `src/components/notices/notice-card.tsx` | Single notice card UI component |
| `src/hooks/use-notices.ts` | Firestore hooks: `useNotices`, `useAddNotice`, `useDeleteNotice`, `usePinNotice` |

### Firestore
- New collection: `notices` (or `demo_notices` in demo mode)
- Document fields: `title`, `body`, `pinned` (boolean), `createdAt` (timestamp), `createdBy` (user email)
- Uses existing `getCollectionName()` pattern — fully demo-mode safe

### How it connects to the existing app
- Add "Notices" link to sidebar in `_app.tsx` (under Overview group)
- Add "Notices" tab to mobile nav in `mobile-nav.tsx`
- No changes to any existing hooks, routes, or data logic

### Rules
- Only signed-in staff can add/delete/pin notices (disabled in demo mode, same as other write operations)
- Demo mode users can read notices but not create them

---

## Feature 2 — Per-Student Attendance History (Add to Student Profile)

### What it does
On the student profile page (`/student/:id`), a new collapsible section shows the student's attendance record for the current month — which days they were present, absent, or not yet recorded. Displays as a simple calendar grid or dated list.

### New files to create
| File | Purpose |
|---|---|
| `src/components/students/attendance-history.tsx` | The calendar/list UI component |

### Existing files to modify
| File | Change |
|---|---|
| `src/routes/_app/student.$studentId.tsx` | Import and render `<AttendanceHistory studentId={s.id} />` below the form, inside the main card — only for existing students (not `isNew`) |

### Data
- Uses `fetchAttendanceForDate` (already exists in `use-students.ts`) to query per-student records
- OR add a new `useStudentAttendanceHistory(studentId, month)` hook that queries: `where("studentId", "==", id)` filtered to the selected month
- No new Firestore collections needed — reads from existing `attendance` collection

### Rules
- Only shown for existing students, not on the "new student" form
- Month picker defaults to current month
- Read-only — no editing of attendance from this view

---

## Feature 3 — Monthly Attendance PDF (Add to Reports Page)

### What it does
On the attendance report page (`/attendance/:classId`), add a second button: "Monthly Report". Teacher picks a month, and a PDF is generated showing all students as rows and all days of the month as columns (like a traditional attendance register).

### New files to create
| File | Purpose |
|---|---|
| `src/lib/pdf-monthly.ts` | Monthly PDF generation logic (separate from daily `pdf.ts`) |

### Existing files to modify
| File | Change |
|---|---|
| `src/routes/_app/attendance.$classId.tsx` | Add "Monthly PDF" button + month picker input. On click, calls `generateMonthlyAttendancePdf()` |

### Data
- Add `useAttendanceForMonth(classId, month)` hook in `use-students.ts`
- Queries attendance collection with `where("class", "==", classId)` — then filters client-side by month
- Uses `jsPDF` + `jspdf-autotable` (already installed) — same as daily PDF

### Rules
- No new Firestore collection
- No changes to existing `pdf.ts` or `generateAttendancePdf()`
- The new `pdf-monthly.ts` is entirely separate

---

## Feature 4 — Student Profile PDF Download (Add to Student Profile)

### What it does
On the student profile Actions card (right sidebar), add a "Download Profile" button. Generates a clean PDF with the student's photo, name, class, gender, roll number, parent names, address, and custom fields.

### New files to create
| File | Purpose |
|---|---|
| `src/lib/pdf-student.ts` | Student profile PDF generation logic |

### Existing files to modify
| File | Change |
|---|---|
| `src/routes/_app/student.$studentId.tsx` | Add "Download Profile" button in the Actions card — calls `generateStudentProfilePdf(s)` |

### Data
- No Firestore reads needed — all data is already loaded in the student profile component via `useStudentById`
- Uses `jsPDF` (already installed)

### Rules
- Disabled for new students (`isNew === true`)
- If student has a profile photo, attempts to include it (base64 via `fetch()`)
- Falls back gracefully if photo can't be loaded

---

## 📋 Implementation Order

| # | Feature | New Files | Modified Files | Effort |
|---|---|---|---|---|
| 1 | Student Profile PDF | `pdf-student.ts` | `student.$studentId.tsx` | Small |
| 2 | Monthly Attendance PDF | `pdf-monthly.ts` | `attendance.$classId.tsx`, `use-students.ts` | Small |
| 3 | Attendance History on Profile | `attendance-history.tsx` | `student.$studentId.tsx` | Medium |
| 4 | Notice Board | `notices.tsx`, `notice-card.tsx`, `use-notices.ts` | `_app.tsx`, `mobile-nav.tsx` | Medium |

Start with 1 & 2 (PDF features) — they're low risk, self-contained, and immediately useful. Then 3 & 4.

---

## ⚠️ Rules for All Features

1. Never hardcode Firestore collection names — always use `getCollectionName(name, isDemoMode)`
2. All browser APIs (`window`, `navigator`) must be wrapped in `typeof window === "undefined"` check (SSR safety)
3. All write operations disabled in demo mode — check `isDemoMode` before any `addDoc`/`setDoc`/`deleteDoc`
4. Do not edit `routeTree.gen.ts` — it is auto-generated
5. Do not reinstall packages — `jspdf`, `jspdf-autotable`, `cmdk`, `firebase` are already installed

---

*Plan created: 22 May 2026 | GHS Kotabagi Student Portal*
*Total: 4 features | New files: 5 | Modified files: 4*
