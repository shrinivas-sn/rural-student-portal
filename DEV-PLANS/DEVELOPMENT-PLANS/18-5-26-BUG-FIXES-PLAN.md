# 🐛 Logic Bug Fixes Plan
**Date:** 18 May 2026  
**App:** Rural Student Portal (GHS Kotabagi)  
**Priority:** Fix these BEFORE adding new features — bugs corrupt real student data

---

> [!CAUTION]
> Bugs 1, 2, 3, and 4 are directly related to each other and must be fixed together.
> Fixing only one of them will NOT fully solve the duplicate attendance problem.

---

## Bug 1 — ⭐ Duplicate Attendance: Stale Closure in Interval

**Severity:** 🔴 Critical  
**File:** `src/components/attendance/attendance-scanner.tsx` — line 75  
**Status:** Active — confirmed by user

### What is happening
The `marked` variable (a `Set<string>` that tracks which students have already been marked today) is stored in React `useState`. The interval that runs every 1500ms (line 63) is a JavaScript closure — it captures a **snapshot** of `marked` at the exact moment the interval was created. React state updates do NOT update the closure's reference.

**Consequence:** Every 1500ms tick reads the original empty `marked` Set, completely ignoring any students that were already saved to Firestore. The guard `!marked.has(match.label)` on line 75 **never returns true** for already-marked students, so the same student gets a new Firestore document written every 1.5 seconds for as long as their face is in the camera frame.

### Why this specific example happens
- Teacher starts scanner at 9:00 AM
- Student A's face is detected → written to Firestore → `setMarked(...)` is called
- But the interval callback still holds the old empty Set reference
- 1.5 seconds later → Student A's face is detected again → written to Firestore again
- This repeats indefinitely while the student is in frame

### Fix Plan
**Replace `useState` with `useRef` for the `marked` Set:**

- Change `const [marked, setMarked] = useState<Set<string>>(new Set())` to `const markedRef = useRef<Set<string>>(new Set())`
- Inside the interval, check `!markedRef.current.has(match.label)` instead of `!marked.has(match.label)`
- After a successful write, call `markedRef.current.add(student.id)` directly — no state setter needed
- For the UI badge that shows "X marked today", keep a separate `useState<number>` counter that increments by 1 after each successful mark — this is safe for display only

**Files to change:**
- `src/components/attendance/attendance-scanner.tsx`

---

## Bug 2 — Duplicate Attendance: No Cross-Session Guard

**Severity:** 🔴 Critical  
**File:** `src/components/attendance/attendance-scanner.tsx`  
**Status:** Active

### What is happening
Even after fixing Bug 1, the `markedRef` (or `marked` Set) only lives **in memory for the current scanner session**. The moment a teacher clicks "Stop" and then "Start Scanner" again, the Set resets to empty. All students can be marked present again, creating new Firestore documents for the same `studentId + date` combination.

### Why this matters
- A teacher scans attendance at 9 AM — all 40 students are marked
- 5 minutes later, teacher accidentally clicks "Stop" then "Start" 
- All 40 students get marked again — now 80 records exist in Firestore for today
- The dashboard shows 80 instead of 40

### Fix Plan
**Before writing to Firestore, check if a record already exists for the same `studentId` and `date`:**

Step 1: At the point a face is matched (inside the interval), before calling `addDoc`, run a Firestore query:
```
query(
  collection(db, colName),
  where("studentId", "==", student.id),
  where("date", "==", today)
)
```

Step 2: If the query returns 1 or more documents → skip writing, just add to `markedRef` silently

Step 3: If the query returns 0 documents → proceed with `addDoc` as before

Step 4: On scanner `start`, pre-load today's already-marked students from Firestore and pre-populate `markedRef.current` with their IDs — this prevents any re-marking even after a page refresh

**Files to change:**
- `src/components/attendance/attendance-scanner.tsx`
- `src/hooks/use-students.ts` — add a helper `fetchTodayAttendanceIds(date, isDemoMode)` that returns a `Set<string>` of already-marked student IDs

---

## Bug 3 — Dashboard Shows Inflated "Present Today" Count

**Severity:** 🔴 Critical  
**File:** `src/routes/_app/index.tsx` — line 38  
**Status:** Active (caused by Bugs 1 & 2)

### What is happening
```
presentToday: attendance.length
```
This counts **every attendance document** in Firestore for today — including duplicates. If a student was marked 5 times due to Bug 1, they count as 5 in the dashboard total.

### Example
- 40 students, each marked 3 times due to scanner running = 120 records
- Dashboard shows "120 present today" — impossible and alarming

### Fix Plan
**Deduplicate by `studentId` before counting:**

Change the stat calculation to:
```
presentToday: new Set(attendance.map((a) => a.studentId)).size
```

This counts how many **unique students** have at least one attendance record for today, regardless of how many duplicate records exist.

**Also fix the same issue in the attendance cards section on the dashboard (line 81):**
```
// WRONG: attendance.filter((a) => a.class === cls).length
// RIGHT: new Set(attendance.filter((a) => a.class === cls).map((a) => a.studentId)).size
```

**Files to change:**
- `src/routes/_app/index.tsx`

---

## Bug 4 — Attendance Report Count Also Inflated

**Severity:** 🟠 High  
**File:** `src/routes/_app/index.tsx` — line 81  
**Status:** Active (same root cause as Bug 3)

### What is happening
In the "Today's Attendance" card on the dashboard, each class card shows `present/total`. The `present` count is calculated as:
```
attendance.filter((a) => a.class === cls).length
```
This counts raw documents, not unique students. Same inflation problem as Bug 3.

### Fix Plan
Same fix as Bug 3 — wrap with `new Set(...).size` to count unique `studentId` values per class. This is a one-line change per class, same as above.

**Files to change:**
- `src/routes/_app/index.tsx`

---

## Bug 5 — Date Becomes Stale (Scanner Open Overnight)

**Severity:** 🟠 High  
**File:** `src/components/attendance/attendance-scanner.tsx` — line 24  
**Status:** Latent (happens if scanner runs past midnight)

### What is happening
```
const today = format(new Date(), "yyyy-MM-dd")
```
This is computed **once** when the component first renders. It never updates. If a teacher:
- Starts the scanner at 11:55 PM
- It runs past midnight into a new day (12:00 AM)

All attendance after midnight is saved with **yesterday's date** in Firestore, silently corrupting records.

### Fix Plan
**Move date computation inside the interval callback, not outside:**

Instead of computing `today` once at component mount, compute it fresh on every interval tick:
```
// Inside the setInterval callback, at the top:
const currentDate = format(new Date(), "yyyy-MM-dd")
// Use currentDate instead of today for all Firestore writes
```

This adds zero overhead (it's just a string format call) and ensures the date is always correct.

**Files to change:**
- `src/components/attendance/attendance-scanner.tsx`

---

## Bug 6 — Face API Loads All 5 Models (Only 3 Needed for Attendance)

**Severity:** 🟡 Medium  
**File:** `src/lib/face-api.ts` — lines 14–19  
**Status:** Active — wastes bandwidth on every visit

### What is happening
`getFaceApi()` loads all 5 face-api.js models on every call:
- `tinyFaceDetector` ← needed for attendance
- `faceLandmark68Net` ← needed for attendance
- `faceRecognitionNet` ← needed for attendance
- `ssdMobilenetv1` ← **only needed for Mood Monitor**
- `faceExpressionNet` ← **only needed for Mood Monitor**

Each model is several MB. Teachers going to the attendance page unnecessarily download ~2 extra models (~8-10MB extra), which is a serious problem on slow rural internet connections.

### Fix Plan
**Split into two separate loader functions:**

1. `getAttendanceFaceApi()` — loads only the 3 attendance models
2. `getMoodFaceApi()` — loads all 5 models (the extra 2 for expressions)

Each function has its own `modelsLoadingPromise` cache so they don't re-download on repeated calls.

**Wire up:**
- `AttendanceScanner` calls `getAttendanceFaceApi()`
- `MoodMonitor` calls `getMoodFaceApi()`

**Files to change:**
- `src/lib/face-api.ts`
- `src/components/attendance/attendance-scanner.tsx`
- `src/components/mood/mood-monitor.tsx`

---

## Bug 7 — Voice Command Stale Closure (Causes Unexpected Re-starts)

**Severity:** 🟡 Medium  
**File:** `src/hooks/use-voice-command.ts` — line 103  
**Status:** Active

### What is happening
The `start` function in `useVoiceCommand` has `onIntent` in its `useCallback` dependency array (line 103):
```
}, [onIntent, stop]);
```

In `_app.tsx`, the `onIntent` callback is defined as an inline arrow function passed directly to `useVoiceCommand(...)`. In React, **inline arrow functions get a new reference on every render** — even if the function body is identical.

This means:
- Every re-render of the `Header` component creates a new `onIntent` reference
- This triggers `start` to be recreated
- If the user is mid-voice-command, the recognition instance could be stale or duplicated

### Fix Plan
**Wrap the `onIntent` callback in `useCallback` in `_app.tsx`:**

In the `Header` function in `_app.tsx`, wrap the callback passed to `useVoiceCommand` with `useCallback` and proper dependencies. This gives it a stable reference across renders.

**Files to change:**
- `src/routes/_app.tsx` — wrap the `useVoiceCommand` callback in `useCallback`

---

## Bug 8 — No Duplicate Roll Number Validation

**Severity:** 🟡 Medium  
**File:** `src/routes/_app/student.$studentId.tsx` — `handleSave` function (line 88)  
**Status:** Active

### What is happening
When saving a new or existing student, the `handleSave` function only checks if the `name` field is not empty:
```
if (!s.name?.trim()) {
  toast.error("Name is required.");
  return;
}
```

There is **no check** for duplicate roll numbers within the same class. A teacher can create:
- Roll No. 15 → "Raju Kumar" → Class 8
- Roll No. 15 → "Priya Sharma" → Class 8

Both save successfully. This causes:
- Sorting by roll number in student lists to show two students at the same position
- PDF reports to be confusing with two "Roll 15" entries
- Attendance records potentially showing wrong students

### Fix Plan
**Before saving, check for duplicate roll number in the same class:**

In `handleSave`:
1. If `s.rollNumber` is not empty, filter the existing `students` array (already loaded in the component via `useStudents`) to find any student where:
   - `rollNumber === s.rollNumber`
   - `standard === s.standard`
   - `id !== studentId` (exclude the current student being edited)
2. If a match is found, show `toast.error("Roll number already exists in this class.")` and return early without saving

This requires no extra Firestore query since `useStudents()` already loads all students.

**Files to change:**
- `src/routes/_app/student.$studentId.tsx`
- `src/hooks/use-students.ts` — the `useStudents()` data is already available via the hook; just pass the full list into the save handler

---

## Bug 9 — Theme Flash on First Load (SSR/Hydration Issue)

**Severity:** 🟡 Medium  
**File:** `src/contexts/theme-context.tsx` — lines 13–21  
**Status:** Active

### What is happening
```tsx
const [theme, setTheme] = useState<Theme>("light");   // starts as light

useEffect(() => {                                      // runs AFTER first render
  const stored = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("...").matches;
  const initial = stored ?? (prefersDark ? "dark" : "light");
  setTheme(initial);
}, []);
```

React renders the UI once with `"light"`, sends it to the browser, **then** the `useEffect` fires and potentially changes to `"dark"`. The user sees a brief white flash even in dark mode.

### Fix Plan
**Initialize state from localStorage/system preference synchronously using a lazy initializer:**

Change:
```
const [theme, setTheme] = useState<Theme>("light");
```
To:
```
const [theme, setTheme] = useState<Theme>(() => {
  if (typeof window === "undefined") return "light";  // SSR safety
  const stored = localStorage.getItem("theme") as Theme | null;
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
});
```

The lazy initializer runs **synchronously before the first render**, so the correct theme is applied immediately — no flash.

Then remove the first `useEffect` that was setting the initial theme (lines 15–21), keeping only the second `useEffect` that applies the class to `document.documentElement`.

**Files to change:**
- `src/contexts/theme-context.tsx`

---

## Bug 10 — PDF Report Has No Date Filter Guard

**Severity:** 🟡 Medium  
**File:** `src/lib/pdf.ts` — line 25  
**Status:** Latent

### What is happening
The `generateAttendancePdf` function receives an `attendance` array and uses:
```
const record = attendance.find((r) => r.studentId === student.id);
```

This function **trusts the caller to pass correctly-filtered data**. It does not filter by `date` internally. The caller in `attendance.$classId.tsx` does pass the right date-filtered data currently. But:
1. If the caller ever passes a full unfiltered attendance array (easy mistake during future development), every student would show as "Present" even if they were absent that day
2. If Bug 1/2 exist and there are duplicate records, `find()` returns only the first match — the PDF might show a student as "Present" based on an old duplicate record from a different date that slipped in

### Fix Plan
**Add internal date filtering inside `generateAttendancePdf`:**

Add a `date` parameter (it already exists) and filter the `attendance` array internally:
```
const todayAttendance = attendance.filter((r) => r.date === date);
```
Then use `todayAttendance` for all subsequent lookups. This makes the function defensive — it will always produce correct output regardless of what the caller passes.

Also change `attendance.find()` to `todayAttendance.find()`.

**Files to change:**
- `src/lib/pdf.ts`

---

## Fix Priority Order

| # | Bug | Severity | Fix First? |
|---|---|---|---|
| 1 | Duplicate attendance — stale closure | 🔴 Critical | Yes — fix together with 2 & 3 |
| 2 | Duplicate attendance — cross-session | 🔴 Critical | Yes — fix together with 1 & 3 |
| 3 | Dashboard inflated present count | 🔴 Critical | Yes — fix together with 1 & 2 |
| 4 | Attendance cards inflated count | 🟠 High | Fix right after 1-2-3 |
| 5 | Date becomes stale overnight | 🟠 High | Fix in same pass as 1-2-3 |
| 7 | Voice command stale closure | 🟡 Medium | Fix separately |
| 8 | Duplicate roll number validation | 🟡 Medium | Fix separately |
| 9 | Theme flash on first load | 🟡 Medium | Already partially fixed — check |
| 6 | Face API loads extra models | 🟡 Medium | Fix after core bugs |
| 10 | PDF has no internal date filter | 🟡 Medium | Fix last |

---

## Files That Need to Change (Bug Fixes Only)

| File | Bugs Fixed |
|---|---|
| `src/components/attendance/attendance-scanner.tsx` | Bug 1, 2, 5 |
| `src/routes/_app/index.tsx` | Bug 3, 4 |
| `src/lib/face-api.ts` | Bug 6 |
| `src/routes/_app.tsx` | Bug 7 |
| `src/routes/_app/student.$studentId.tsx` | Bug 8 |
| `src/contexts/theme-context.tsx` | Bug 9 |
| `src/lib/pdf.ts` | Bug 10 |
| `src/hooks/use-students.ts` | Bug 2 (new helper function) |

---

*Bug analysis completed: 18 May 2026 | GHS Kotabagi Student Portal*  
*Total bugs found: 10 | Critical: 3 | High: 2 | Medium: 5*
