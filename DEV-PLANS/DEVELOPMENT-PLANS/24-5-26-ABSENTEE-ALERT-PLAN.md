# F3: Absentee Alert + WhatsApp Notify — Implementation Plan
**Date:** 24 May 2026
**Status:** Planned — Not Started
**Feature Code:** F3
**Effort:** Low | **Impact:** High

---

## What We Are Building

After a teacher finishes scanning attendance for a class, instead of just navigating back to the dashboard, the app will automatically show a popup listing every student who is absent that day. Next to each absent student's name is a one-tap "Notify Parent" button that opens WhatsApp on the teacher's phone with a pre-filled message ready to send.

---

## User Journey (Step by Step)

1. Teacher opens the app and navigates to **Attendance**.
2. Teacher selects the class to scan (e.g., **Class 8**).
3. Face scanner runs — students walk in, faces are matched, they are marked Present automatically.
4. Teacher taps **"Save Attendance"** when done.
5. App saves the attendance records to Firestore as usual.
6. Immediately after saving, a **popup Dialog** appears:
   - Title: *"Attendance Saved ✓"*
   - Subtitle: *"4 students were absent today in Class 8"*
   - A list of the 4 absent students with their names and profile photos.
   - Each student row has a **"Notify Parent on WhatsApp"** button.
7. Teacher taps the button for Student A. WhatsApp opens with:
   *"Dear Parent, [Student Name] of Class 8 was absent today, 24/05/2026. Please ensure regular attendance. — GHS Kotabagi"*
8. Teacher sends the message in WhatsApp, returns to the app, taps the next student.
9. Teacher taps **"Done"** or **"Close"** to dismiss the popup and return to dashboard.

> **Key Point:** The popup is class-specific. It only shows absentees from the class just scanned. When the teacher later scans Class 9, a fresh popup will show Class 9's absentees.

---

## What Needs to Be Built

### Step 1 — Add Parent Phone to Student Data
- Add `parentPhone` (optional string) to the `Student` type in `lib/types.ts`.
- Add a **"Parent Phone Number"** input field to the student edit form in `routes/_app/student.$studentId.tsx`.
- This field is optional — if no phone is added, the WhatsApp button is greyed out with a small "Add phone to enable" tooltip.

### Step 2 — Post-Attendance Absentee Query
- In `routes/_app/attendance.$classId.tsx`, after the "Save Attendance" action completes successfully:
  - Fetch the full student list for the current class.
  - Compare against who was just marked Present today.
  - Everyone **not marked Present** = Absent today.
  - Store this absentee list in local component state.

### Step 3 — Show the Absentee Popup Dialog
- Reuse the existing `Dialog` component from `components/ui/dialog.tsx`.
- Dialog opens automatically after save completes (not a user-triggered open).
- Shows the count, absentee list, and per-student WhatsApp button.
- Has a "Done" button to close and return to dashboard.

### Step 4 — WhatsApp Deep Link Button
- Each student's "Notify Parent" button constructs a URL:
  ```
  https://wa.me/91{parentPhone}?text={encoded_message}
  ```
- Message template:
  ```
  Dear Parent, {studentName} of Class {standard} was absent today, {indianDate}. 
  Please ensure regular attendance. — GHS Kotabagi
  ```
- Tapping this link opens WhatsApp on the teacher's device with the message pre-filled.
- If `parentPhone` is empty → button is disabled, shows "No phone on record".
- **No API needed. No cost. No backend. Just a URL.**

---

## Files to Touch

| File | Change |
|---|---|
| `lib/types.ts` | Add `parentPhone?: string` to the `Student` interface |
| `routes/_app/student.$studentId.tsx` | Add parent phone input in edit form |
| `routes/_app/attendance.$classId.tsx` | Add post-save absentee query + trigger Dialog |
| `components/ui/dialog.tsx` | Reuse as-is — no changes needed |
| `hooks/use-students.ts` | No changes needed — student data already fetched |

---

## What We Are NOT Building (Deliberately Kept Out)

- **No SMS integration** — WhatsApp deep link is enough, no API cost.
- **No automated sending** — Teacher manually taps send in WhatsApp. This keeps it DPDP-safe (human in the loop).
- **No notification history log** — Can be added later as F3-B if needed.
- **No Chronic Absentees section** — This can be a separate feature (linked to F5 At-Risk Flag).

---

## Dependencies

- `parentPhone` field must be added to student records **before** the WhatsApp button is useful. Teachers will need to fill this in for each student's profile.
- No new npm/bun packages required.
- No new Firestore collections required.

---

## Demo Mode Behaviour

- The absentee popup will work in Demo Mode using `demo_students` and `demo_attendance` collections — no special handling needed.
- Demo student records won't have real phone numbers, so the WhatsApp button will show as disabled for most demo students (expected behaviour).

---

## Definition of Done

- [ ] `parentPhone` field exists on Student type and is editable in the student form.
- [ ] After saving attendance, a Dialog automatically appears listing that class's absent students.
- [ ] Each absent student with a phone number has a working "Notify Parent" WhatsApp button.
- [ ] Students without a phone number show a disabled button with a tooltip.
- [ ] Dialog has a "Done" button that closes it and navigates to the dashboard.
- [ ] Feature works correctly for all 3 classes (8, 9, 10) independently.
- [ ] No existing attendance marking logic is broken.
- [ ] Demo mode still works correctly.
