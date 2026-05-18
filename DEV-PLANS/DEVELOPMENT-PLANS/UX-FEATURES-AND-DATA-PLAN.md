# ✨ UX Polish, New Features & Data Plan
**Category:** UX Improvements + New App Features + Data & Reporting  
**Priority:** 🟠 High to 🟢 Feature

---

## SECTION A — UX Polish

---

### A1. Skeleton Loading States

**Problem:** While Firestore data loads, pages either show blank content or plain text like `"Loading student..."` (line 82 of `student.$studentId.tsx`).

**Solution:** Use the existing ShadCN `<Skeleton>` component (it's in `components/ui/`) to show animated placeholder shapes.

**Where to add skeletons:**

**Student Profile (`student.$studentId.tsx`):**
- Create a `StudentProfileSkeleton` component inside the same file
- Show: skeleton avatar circle (h-20 w-20), 4 skeleton input bars in a 2-col grid, a skeleton button row
- Render it when `s === null` instead of the plain loading text

**Student List (`students.$classId.$gender.tsx`):**
- While `students` data is loading (`isLoading` from `useStudents()`), render 6 skeleton cards in the same grid layout as real student cards
- Each skeleton card: avatar circle + two lines of text

**Dashboard (`index.tsx`):**
- While `students` is loading, show 4 skeleton stat cards (same grid-cols-2/4 layout)
- Charts section: show a single skeleton rect while recharts data isn't ready

---

### A2. Auto-Detect System Dark Mode

**File:** `src/contexts/theme-context.tsx`

**Problem:** The theme defaults to `"light"` hardcoded. A teacher who uses dark mode on their phone gets a blinding white screen on first load.

**Fix — Two parts:**

**Part 1: Read system preference on first load**
Change the `useState` initial value from `"light"` to a function that reads `window.matchMedia`:
```
Initial value logic:
1. Check localStorage for a saved preference first
2. If found, use that
3. If not found, read window.matchMedia("(prefers-color-scheme: dark)")
4. Default to "light" only if neither is available
```

**Part 2: Persist manual toggles to localStorage**
When the user manually clicks the theme toggle button (in `_app.tsx`), save the chosen theme to `localStorage` so it is remembered on next visit.

---

### A3. Confirmation Toast with Undo (Student Delete)

**File:** `src/routes/_app/student.$studentId.tsx` — `handleDelete` function (lines 111–118)

**Problem:** When a student is deleted, it's instant and permanent. One accidental tap destroys the data.

**Solution:** Change the flow to a "soft delete":
1. When delete is confirmed, show a Sonner toast with a **5-second countdown** and an **"Undo" button**
2. Set a `setTimeout` for 5000ms — only THEN actually call `remove.mutateAsync()`
3. If user clicks "Undo" in the toast, call `clearTimeout` to cancel
4. The `sonner` package (already installed, `"sonner": "^2.0.7"`) supports this via `toast()` with action buttons

---

### A4. Onboarding Flow for Fresh Setup

**Problem:** When the app is freshly installed with no students, the dashboard shows empty charts and zero stats with no guidance.

**Solution:** Add a first-time onboarding banner:
- Check if `students.length === 0` on the dashboard
- Show a multi-step guide card:
  - Step 1: "Add your first students — go to Class 8, 9, or 10"
  - Step 2: "Set up face recognition for attendance"
  - Step 3: "Try voice commands using the mic button"
- Each step has a button that navigates to the correct page
- A "dismiss" button stores a `onboarded: true` flag in `localStorage` to hide it after setup

**File:** `src/routes/_app/index.tsx` — add above the stats grid

---

### A5. Better Empty State for Student List

**File:** `src/routes/_app/students.$classId.$gender.tsx` — lines 138–142

**Current:** A plain dashed border div with `"No students yet."` text.

**Improved empty state should have:**
- A centered icon (e.g. `UserPlus` from lucide-react)
- A heading: `"No students in this group yet"`
- A subtitle: `"Add your first student or import from CSV"`
- Two buttons side by side: `"Add Student"` (primary) and `"Import CSV"` (outline)
- This makes empty states actionable instead of dead ends

---

### A6. Print-Friendly Stylesheet

**File:** `src/styles.css`

**What:** Add a `@media print` block that hides non-content UI for clean browser printing:
- Hide: sidebar, header, mobile nav bar, all buttons
- Show: page title, student info, attendance table
- Force white background and black text for ink saving
- Add school logo and date at the top via CSS `::before` on the print root

**Why useful:** Teachers in rural schools often need to print attendance sheets or student lists to share physically or file as records.

---

### A7. Page Transition Animations

**File:** `src/routes/_app.tsx` — the `<main>` element (line 51)

**What:** When navigating between pages, add a subtle fade-in animation so the transition feels smooth instead of jarring.

**How:**
- `tw-animate-css` is already installed (`"tw-animate-css": "^1.3.4"`)
- Get the current `pathname` from `useRouterState`
- Add `key={pathname}` to the `<main>` element — React will remount it on each route change
- Add `className="... animate-in fade-in duration-200"` to the `<main>` element
- This gives a 200ms fade-in on every page navigation with zero extra packages

---

## SECTION B — New Features

---

### B1. Global Student Search (Command Dialog)

**What:** A search bar accessible from anywhere in the app that instantly finds any student by name or roll number.

**How to implement:**

**New file:** `src/components/layout/global-search.tsx`
- Uses ShadCN `<Command>` component (the `cmdk` package `"cmdk": "^1.1.1"` is already installed)
- Opens on: clicking a search icon in the header OR pressing `Ctrl+K` / `Cmd+K`
- Inside the dialog: a text input that filters all students from `useStudents()` in real time
- Each result shows: avatar + name + roll number + class badge
- Clicking a result navigates to `/student/${id}` and closes the dialog

**Files to edit:**
- `src/routes/_app.tsx` — add search icon button to `Header()`, add `<GlobalSearch />` component
- `src/components/ui/command.tsx` — should already exist from ShadCN setup

---

### B2. Student PDF Profile / Report Card Download

**What:** One-click download of a complete student profile as a formatted PDF.

**New function in `src/lib/pdf.ts`:** `generateStudentProfilePdf(student: Student)`

**PDF should contain:**
- Header with school name ("GHS Kotabagi") and school logo (from `/images/school-logo.jpg`)
- Student photo (left column) + Name, Roll No., Class, Gender (right column)
- A table with: DOB, Father's Name, Mother's Name, Address
- Custom fields section (if any)
- Footer with generated date and "Confidential — GHS Kotabagi"

**`jspdf` and `jspdf-autotable` are ALREADY installed** — no new packages needed.

**File to edit:** `src/routes/_app/student.$studentId.tsx`
- Add a `<Button variant="outline">` with a `FileText` + "Download Profile" label
- Place it in the action buttons area
- On click, call `generateStudentProfilePdf(s)`

---

### B3. Attendance History Calendar (Per Student)

**What:** On the student profile page, a visual calendar showing the student's attendance history — green dots on days present, empty on days absent.

**How to implement:**

**New hook in `src/hooks/use-students.ts`:** `useStudentAttendanceHistory(studentId)`
- Queries Firestore `attendance` collection where `studentId == id`
- Returns an array of `{ date: string, present: boolean }` objects

**New component:** `src/components/students/attendance-calendar.tsx`
- Uses `react-day-picker` (already installed: `"react-day-picker": "^9.14.0"`)
- Marks dates with a green dot modifier where attendance record exists
- Shows current month by default, with prev/next month navigation

**File to edit:** `src/routes/_app/student.$studentId.tsx`
- Add `<AttendanceCalendar studentId={studentId} />` as a new card section below the documents section

---

### B4. Notice Board / Announcements Page

**What:** A new page where school admin can post notices and announcements visible to all staff.

**New files to create:**
- `src/routes/_app/notices.tsx` — The page route (`/notices`)
- `src/hooks/use-notices.ts` — Firestore hooks
- `src/components/notices/notice-card.tsx` — Individual notice card UI

**Firestore structure:**
```
Collection: "notices" (or "notices_demo" for demo mode)
Document fields:
  - id: string (auto)
  - title: string
  - body: string
  - createdAt: timestamp
  - createdBy: string (user displayName)
  - pinned: boolean
```

**Hooks needed in `use-notices.ts`:**
- `useNotices()` — realtime list, same onSnapshot pattern as `useStudents()`
- `useAddNotice()` — mutation to add notice
- `useDeleteNotice()` — mutation to delete notice

**Page UI (`notices.tsx`):**
- A form at the top (staff only, hidden in demo mode): Title + Body textarea + Pin checkbox + "Post" button
- Below: list of notice cards sorted by newest first, pinned notices always on top
- Each card: title, body, date, author, delete button (staff only)

**Sidebar addition (`_app.tsx`):** Add a "Notices" `SidebarMenuItem` under the Overview group, using a `Bell` or `Megaphone` icon.

---

### B5. Floating "Quick Scan" FAB Button

**What:** A floating action button (FAB) on mobile that opens the attendance scanner directly with one tap.

**File:** `src/routes/_app.tsx` — add inside `AppLayout()` render

**Specs:**
- Position: `fixed bottom-20 right-4` (above the bottom nav bar)
- Only on mobile: `className="... md:hidden"`
- Icon: `ScanFace` from lucide-react
- Background: `bg-gradient-primary` (already defined in `styles.css`)
- Shape: circle — `rounded-full h-14 w-14`
- Shadow: `shadow-elegant` (already defined in `styles.css`)
- Animation: subtle `animate-bounce` or pulse ring effect to draw attention
- `onClick`: `router.navigate({ to: "/attendance" })`

---

## SECTION C — Data & Reporting

---

### C1. Monthly Attendance Summary View

**What:** A view showing each student's attendance percentage for an entire month — not just a single day.

**New UI location:** Add a "Monthly View" toggle button on the Attendance Report page (`attendance.$classId.tsx`) next to the existing date picker.

**How to implement:**

**New hook:** `useAttendanceForMonth(month: string, isDemoMode)` in `use-students.ts`
- Queries Firestore attendance collection where `date >= month-01` and `date <= month-31`
- Groups records by `studentId`
- Returns `{ studentId, presentCount, totalDays, percentage }[]`

**UI change in `attendance.$classId.tsx`:**
- Add a toggle: `"Daily View"` | `"Monthly View"` (use ShadCN Tabs)
- In monthly view, the table shows: Roll | Name | Present Days | Total Days | % | Status badge (Good/At Risk)

---

### C2. Low Attendance Alerts

**What:** Students with attendance below 75% are automatically flagged.

**Where to show:**
- On the Class view (`class.$classId.tsx`): add a small alert badge on the Boys/Girls card if any student is at risk
- On the Student List (`students.$classId.$gender.tsx`): add a red `AlertTriangle` icon next to the student name if their attendance is below 75%
- On the Student Profile (`student.$studentId.tsx`): show a prominent warning banner if attendance is low

**How to calculate:** Derived from the monthly attendance hook above (C1). Pass the percentage into existing list components via a derived `useMemo` that marks each student as `atRisk: true/false`.

---

### C3. Bulk Student Edit

**What:** A way to update roll numbers or reassign class for many students at once without opening each profile individually.

**Where:** Add a "Bulk Edit" mode toggle button on the student list page (`students.$classId.$gender.tsx`).

**How it works:**
- Clicking "Bulk Edit" turns each student card into an inline editable row (name, roll number become `<Input>` fields)
- A "Save All" button at the top commits all changes in a Firestore `writeBatch` (same pattern as `usePromoteStudents` in `use-students.ts`)
- A "Cancel" button discards all unsaved changes

---

### C4. Full Class Monthly Report PDF

**What:** Download a full PDF of all students in a class with their monthly attendance percentages.

**New function in `src/lib/pdf.ts`:** `generateMonthlyClassReportPdf({ classId, month, students, attendanceSummary })`

**PDF contents:**
- Header: School name + Class + Month
- Table via `jspdf-autotable`: Roll | Name | Gender | Present Days | Total Days | %
- Color coding: red row for <75%, yellow for 75–85%, green for >85%
- Footer: generation date + staff name

**Where to add the button:** On the `attendance.$classId.tsx` page, in the "Monthly View" tab (from C1), add a "Download Monthly Report PDF" button next to the monthly view.

---

## Files Summary

| Action | File |
|---|---|
| CREATE | `src/components/layout/global-search.tsx` |
| CREATE | `src/components/students/attendance-calendar.tsx` |
| CREATE | `src/components/notices/notice-card.tsx` |
| CREATE | `src/hooks/use-notices.ts` |
| CREATE | `src/routes/_app/notices.tsx` |
| MODIFY | `src/routes/_app.tsx` |
| MODIFY | `src/routes/_app/index.tsx` |
| MODIFY | `src/routes/_app/student.$studentId.tsx` |
| MODIFY | `src/routes/_app/students.$classId.$gender.tsx` |
| MODIFY | `src/routes/_app/attendance.$classId.tsx` |
| MODIFY | `src/routes/_app/class.$classId.tsx` |
| MODIFY | `src/hooks/use-students.ts` |
| MODIFY | `src/lib/pdf.ts` |
| MODIFY | `src/contexts/theme-context.tsx` |
| MODIFY | `src/styles.css` |
