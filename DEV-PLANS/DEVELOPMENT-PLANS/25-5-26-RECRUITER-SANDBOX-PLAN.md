# 25-5-26 — Recruiter Sandbox Mode Plan

## Overview

A zero-friction, fully isolated sandbox mode designed specifically for recruiters
and interviewers who want to explore the app as a real staff member — beyond the
read-only demo mode. The recruiter gets dropped directly into a functional staff
dashboard with full write access, without any login or friction.

---

## Problem Being Solved

The current app has two modes:
- **Main app** — real school data. Cannot be shared publicly.
- **Demo mode** — read-only. Recruiters cannot create, edit, or experience
  the full teacher workflow.

Recruiters who review portfolios have very little time. Asking them to request
access, create an account, or click multiple buttons is a barrier that loses
their attention. This feature eliminates that barrier entirely.

---

## User Journey (Recruiter)

1. Recruiter sees the portfolio/resume link:
   `https://yourapp.lovable.app?mode=recruiter`
2. Clicks the link — lands **directly on the full staff dashboard**.
   No login page. No button clicks. Zero friction.
3. They are automatically in the recruiter sandbox — a fully writable
   environment pre-seeded with realistic sample data.
4. They can: add students, mark attendance, view reports, manage notices,
   download PDFs — the complete real teacher experience.
5. They leave. You reset the sandbox from your admin panel when needed.

---

## Architecture

### Mode Detection
- On app load, check for `?mode=recruiter` in the URL query string.
- If detected, set a session-level flag `isRecruiterMode = true`.
- Skip the login page entirely and render the full staff layout directly.
- Store the flag in `sessionStorage` so it persists across page navigations
  within the same tab but resets when the browser is closed.

### Isolated Firestore Collections
All recruiter reads and writes use a `recruiter_` prefix — the same pattern
already used for demo mode (`demo_students`, `demo_attendance`, etc.).

| Real Collection       | Recruiter Collection              |
|-----------------------|-----------------------------------|
| `students`            | `recruiter_students`              |
| `attendance`          | `recruiter_attendance`            |
| `notices`             | `recruiter_notices`               |
| `school_calendar`     | `recruiter_school_calendar`       |
| `staff_roles`         | *(not needed — role is hardcoded)*|
| `substitute_coverage` | `recruiter_substitute_coverage`   |

### Recruiter Role
- The recruiter is treated as a **hardcoded `teacher` role** — no entry in
  `staff_roles` is needed.
- Admin-only features (Delete Student, Staff Management, Promote Students,
  Reset Sandbox) are **hidden** from the recruiter — they only see teacher
  views.
- This means recruiters cannot accidentally access admin tools.

### No File Uploads
- Cloudinary photo uploads are **disabled** in recruiter mode.
- This prevents binary data from accumulating in Cloudinary storage.
- Face scanning still works (uses the existing profile pic URL from seed data).

---

## Pre-Seeded Sample Data

When a recruiter first enters, the `recruiter_` collections are pre-filled
with realistic but fictional data — exactly like demo mode today:

- **~10 students** across Class 8, 9, and 10 with photos, roll numbers,
  parent phone numbers, and addresses.
- **~30 days of attendance records** so the heatmap and attendance history
  look realistic from day one.
- **2–3 notices** with different categories (exam, general, urgent).
- **1–2 school calendar holidays** so that feature is visible.

The seed data is defined in a file like `lib/recruiter-seed.ts` as a static
JSON object — no network calls, no cost.

---

## Admin Reset Button

### Location
Inside the existing **Staff Management page** (`Admin → Staff Management`).

### UI
A dedicated card at the bottom of the page titled **"Recruiter Sandbox"**
containing:
- A status line: `Last reset: 21 May 2026 | 14 students, 312 attendance records`
- A **"🔄 Reset Sandbox"** button (with an `AlertDialog` confirmation to
  prevent accidental resets).

### What Reset Does
1. Deletes all documents in all `recruiter_` prefixed collections.
2. Re-writes the static seed data back into those collections.
3. Shows a success toast: `"Recruiter sandbox reset successfully."`

Only an authenticated admin can see or trigger this button.

---

## Firebase Storage Impact

Recruiter data is plain text — no binary files:
- 10 students × ~500 bytes = ~5KB
- 300 attendance records × ~200 bytes = ~60KB
- Notices + calendar = ~5KB

**Total: ~70KB per sandbox state** — completely negligible on the 1GB
Firestore free tier. Even if never reset, 1,000 test sessions would use ~70MB.

---

## What This Is NOT

- This is **not** a new authentication system.
- This is **not** a new database or Firebase project.
- This is **not** accessible from the plain app URL — only via the
  `?mode=recruiter` portfolio link.
- Recruiters cannot access admin tools (Staff Management, Promote Students,
  Delete Student).

---

## Files to Create / Modify

| Action   | File                                           | Purpose                                      |
|----------|------------------------------------------------|----------------------------------------------|
| Create   | `src/lib/recruiter-seed.ts`                    | Static seed data for the sandbox             |
| Create   | `src/hooks/use-recruiter-mode.ts`              | Hook to detect and manage `isRecruiterMode`  |
| Modify   | `src/routes/__root.tsx`                        | Detect `?mode=recruiter` param on app load   |
| Modify   | `src/contexts/auth-context.tsx`                | Return hardcoded teacher role in recruiter mode |
| Modify   | `src/hooks/use-students.ts`                    | Switch collection prefix when in recruiter mode |
| Modify   | `src/hooks/use-attendance.ts`                  | Switch collection prefix when in recruiter mode |
| Modify   | `src/hooks/use-notices.ts`                     | Switch collection prefix when in recruiter mode |
| Modify   | `src/routes/_app/staff.tsx`                    | Add "Recruiter Sandbox" reset card (Admin only) |
| Modify   | `src/lib/cloudinary.ts`                        | Block uploads when in recruiter mode         |

---

## Build Order

1. `use-recruiter-mode.ts` hook (detection + sessionStorage)
2. `recruiter-seed.ts` (static data)
3. `__root.tsx` URL param detection + skip login
4. `auth-context.tsx` hardcoded teacher role
5. Data hooks — switch collection prefixes
6. `staff.tsx` — reset card with AlertDialog
7. `cloudinary.ts` — upload guard

---

## Status
**Pending — awaiting formal approval before implementation.**
