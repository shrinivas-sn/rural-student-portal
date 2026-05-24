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
