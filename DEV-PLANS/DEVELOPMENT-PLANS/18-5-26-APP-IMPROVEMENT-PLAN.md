# 🏫 GHS Kotabagi — Student Portal: App Improvement Plan
**Date:** 18 May 2026  
**App:** Rural Student Portal (GHS Kotabagi)  
**Framework:** TanStack Start + TanStack Router + React 19 + Tailwind CSS v4 + Firebase Firestore  

---

## 📁 Current Project Structure (Full Overview)

```
rural-student-portal/
├── public/
│   └── images/                        ← School logo & app logo images
├── src/
│   ├── components/
│   │   ├── attendance/
│   │   │   └── attendance-scanner.tsx ← AI face-recognition attendance component
│   │   ├── auth/
│   │   │   └── sign-in-dialog.tsx     ← Staff login dialog (Firebase Auth)
│   │   ├── mood/
│   │   │   └── mood-monitor.tsx       ← AI emotion detection component
│   │   ├── students/
│   │   │   ├── face-scan-dialog.tsx   ← Webcam face capture dialog
│   │   │   └── promote-dialog.tsx     ← Promote students to next class
│   │   ├── tour/
│   │   │   └── app-tour-dialog.tsx    ← User guide/help tour
│   │   └── ui/                        ← ShadCN UI components (button, card, etc.)
│   ├── contexts/
│   │   ├── auth-context.tsx           ← Firebase Auth + Demo mode context
│   │   └── theme-context.tsx          ← Dark/Light theme toggle
│   ├── hooks/
│   │   ├── use-mobile.tsx             ← Detects if screen is mobile size
│   │   ├── use-students.ts            ← All Firestore data hooks (TanStack Query)
│   │   └── use-voice-command.ts       ← Voice navigation commands
│   ├── lib/
│   │   ├── cloudinary.ts              ← Photo upload / compression
│   │   ├── collections.ts             ← Firestore collection name switcher (demo/live)
│   │   ├── csv.ts                     ← CSV export / import for students
│   │   ├── error-page.ts              ← 500 error HTML renderer
│   │   ├── face-api.ts                ← face-api.js model loader
│   │   ├── firebase.ts                ← Firebase app init + Firestore client
│   │   ├── pdf.ts                     ← jsPDF attendance PDF generator
│   │   ├── tour-data.ts               ← User guide step definitions
│   │   ├── types.ts                   ← TypeScript types: Student, CustomField, etc.
│   │   └── utils.ts                   ← Tailwind cn() helper
│   ├── routes/
│   │   ├── __root.tsx                 ← Root HTML shell (replaces index.html)
│   │   ├── _app.tsx                   ← App layout: Sidebar + Header + Outlet
│   │   └── _app/
│   │       ├── index.tsx              ← Dashboard page (/)
│   │       ├── attendance.tsx         ← AI Attendance scanner page (/attendance)
│   │       ├── attendance.$classId.tsx← Attendance report page (/attendance/8,9,10)
│   │       ├── class.$classId.tsx     ← Class overview: Boys/Girls cards (/class/8)
│   │       ├── mood.tsx               ← Mood monitor page (/mood)
│   │       ├── student.$studentId.tsx ← Student profile & edit page (/student/:id)
│   │       └── students.$classId.$gender.tsx ← Student list page (/students/8/male)
│   ├── routeTree.gen.ts               ← Auto-generated route tree (DO NOT EDIT)
│   ├── router.tsx                     ← Router factory with QueryClient context
│   ├── server.ts                      ← SSR server entry with error middleware
│   ├── start.ts                       ← TanStack Start instance definition
│   └── styles.css                     ← Global CSS + Tailwind v4 design system
├── vite.config.ts                     ← Vite config via @lovable.dev wrapper
├── package.json                       ← All dependencies
└── wrangler.jsonc                     ← Cloudflare Workers deploy config
```

---

## 🧠 Current App Features (What Works Today)

| Feature | Page/File | Notes |
|---|---|---|
| Dashboard with stats & charts | `routes/_app/index.tsx` | Bar chart & pie chart via recharts |
| Class overview (Boys/Girls) | `routes/_app/class.$classId.tsx` | Clickable cards for Class 8, 9, 10 |
| Student list (per class & gender) | `routes/_app/students.$classId.$gender.tsx` | Search, CSV import/export |
| Student profile & edit | `routes/_app/student.$studentId.tsx` | Photo, custom fields, documents |
| AI face attendance | `routes/_app/attendance.tsx` | face-api.js webcam recognition |
| Attendance report + PDF | `routes/_app/attendance.$classId.tsx` | Date picker + jsPDF export |
| Mood monitor (AI) | `routes/_app/mood.tsx` | Emotion detection via webcam |
| Dark/Light theme toggle | `contexts/theme-context.tsx` | Manual toggle in header |
| Voice commands | `hooks/use-voice-command.ts` | Navigate by voice |
| Firebase Auth + Demo mode | `contexts/auth-context.tsx` | Staff login, guest demo mode |
| Student promotion | `components/students/promote-dialog.tsx` | Bulk promote class |

---

## ❌ Current Problems & Issues

### 1. No Mobile Bottom Navigation
- **Problem:** The sidebar is the only navigation. On mobile, it collapses to a tiny icon in the top-left that is hard to find.
- **Impact:** Teachers using phones (very common in rural schools) struggle to navigate.
- **Location:** `src/routes/_app.tsx` — the `AppLayout` and `AppSidebar` functions.

### 2. Student Profile Buttons Overflow on Mobile
- **Problem:** In `student.$studentId.tsx` (line 181), the action buttons (`Scan Face`, `Save`, `Delete`) are in a `flex-wrap gap-2` row inside the `CardHeader`. On small screens, they wrap messily and overlap with the avatar.
- **Location:** `src/routes/_app/student.$studentId.tsx` — lines 170–191.

### 3. Attendance Report Table Not Scrollable on Mobile
- **Problem:** The table in `attendance.$classId.tsx` (line 66) has no horizontal scroll wrapper. On mobile, the table gets clipped or squishes columns unusably.
- **Location:** `src/routes/_app/attendance.$classId.tsx` — line 66.

### 4. "Back" Links Are Too Small to Tap
- **Problem:** Back navigation in multiple pages is just tiny gray text (`text-xs text-muted-foreground hover:underline`). Minimum touch target should be 44×44px.
- **Locations:** 
  - `student.$studentId.tsx` line 158–167
  - `students.$classId.$gender.tsx` lines 68–74

### 5. Plain Text Loading State
- **Problem:** While student data loads, only `"Loading student..."` plain text is shown (line 83 of `student.$studentId.tsx`). No visual indication that data is loading.
- **Location:** `src/routes/_app/student.$studentId.tsx` — line 82–84.

### 6. Theme Does Not Auto-Detect System Preference
- **Problem:** `theme-context.tsx` defaults to `"light"` manually. It should respect the user's OS dark/light mode setting on first visit.
- **Location:** `src/contexts/theme-context.tsx`.

### 7. Header School Title Hidden on Small Screens
- **Problem:** The subtitle `"Government High School"` uses `hidden sm:inline` (line 235 in `_app.tsx`) but the school name text `"GHS Kotabagi"` can still overflow at very small widths.
- **Location:** `src/routes/_app.tsx` — line 231–238.

### 8. No Empty State for Dashboard
- **Problem:** If there are no students in the database (fresh setup), the dashboard shows 0s and blank charts without any helpful guidance.
- **Location:** `src/routes/_app/index.tsx`.

---

## ✅ Improvement Plan — Prioritized

---

### 🔴 PHASE 1 — Mobile Navigation (Highest Priority)

**Goal:** Make the app usable on a phone.

#### 1.1 — Add a Mobile Bottom Navigation Bar

**What to create:** A new component `src/components/layout/mobile-nav.tsx`

**How it works:**
- Only visible on screens smaller than `md` (768px) — use `className="fixed bottom-0 ... md:hidden"`
- Contains 4 icon tabs: **Dashboard**, **Classes**, **Attendance**, **Mood**
- Active tab is highlighted using `useRouterState` to get the current pathname (same pattern already used in `_app.tsx` line 68)
- Has a safe-area padding at the bottom for phones with home bars: `pb-safe` or `pb-4`

**Where to add it:**
- Import and place `<MobileNav />` inside the `AppLayout` function in `src/routes/_app.tsx` (after the `<main>` tag, before closing `</div>`)
- Add `pb-20 md:pb-0` to the `<main>` element so page content doesn't hide behind the bottom bar

**Tab definitions:**
```
Tab 1: Dashboard   → /           → Icon: LayoutDashboard
Tab 2: Classes     → /class/8    → Icon: GraduationCap
Tab 3: Attendance  → /attendance → Icon: ScanFace
Tab 4: Mood        → /mood       → Icon: Smile
```

**Styling:** Use a frosted glass effect — `bg-background/80 backdrop-blur-md border-t border-border`

---

#### 1.2 — Hide Sidebar on Mobile (Keep Only Bottom Nav)

**What:** On mobile, the sidebar takes up screen space even in collapsed form.

**How:** Wrap the `<AppSidebar />` component render with a check. Add `className="hidden md:flex"` wrapper around the sidebar or use the `collapsible="offcanvas"` prop in the `<Sidebar>` component for mobile and `collapsible="icon"` for desktop.

**File:** `src/routes/_app.tsx` — lines 44–58.

---

### 🟠 PHASE 2 — Responsive Fixes (Page-by-Page)

#### 2.1 — Student Profile Action Buttons (Mobile Fix)

**File:** `src/routes/_app/student.$studentId.tsx`

**Current code (lines 181–191):**
```tsx
<div className="flex flex-wrap gap-2">
  <FaceScanButton ... />
  <Button>Save</Button>
  <DeleteButton ... />
</div>
```

**Fix:** Move buttons below the avatar row into a dedicated action strip:
- On mobile: Full-width buttons stacked vertically (`flex flex-col w-full gap-2`)
- On desktop: Horizontal row in the card header (`md:flex-row md:w-auto`)
- Also move the button strip OUT of `CardHeader` and INTO `CardContent` as a separate sticky footer inside the form.

#### 2.2 — Attendance Report Table (Horizontal Scroll)

**File:** `src/routes/_app/attendance.$classId.tsx`

**Fix:** Wrap the `<Table>` component in a scroll container:
```tsx
<div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
  <Table>...</Table>
</div>
```
This gives a native horizontal scroll on mobile without breaking the desktop layout.

#### 2.3 — Back Buttons (Touch Target Fix)

**Files:** `student.$studentId.tsx`, `students.$classId.$gender.tsx`

**Fix:** Replace `<Link className="text-xs text-muted-foreground hover:underline">` with a proper `<Button variant="ghost" size="sm">` that uses a `<ChevronLeft>` icon. This guarantees a 44px minimum touch area and looks professional.

```tsx
// Before:
<Link className="text-xs text-muted-foreground hover:underline">← Back to list</Link>

// After:
<Button variant="ghost" size="sm" asChild>
  <Link to="..."><ChevronLeft className="h-4 w-4 mr-1" />Back to Class {classId}</Link>
</Button>
```

#### 2.4 — Dashboard Attendance Cards (Touch-Friendly)

**File:** `src/routes/_app/index.tsx` — lines 84–96

The attendance class cards already have `hover:-translate-y-0.5` which is desktop-only. On mobile, add `active:scale-95` for a tap feedback animation.

---

### 🟡 PHASE 3 — UX & Visual Polish

#### 3.1 — Skeleton Loading States

**What:** Replace the plain `"Loading student..."` text with animated skeleton cards.

**How:** ShadCN already includes `<Skeleton>` in the `ui/` folder. Create a `StudentProfileSkeleton` component:
- Show a skeleton avatar circle (h-20 w-20)
- Show 4 skeleton input-shaped bars in a 2-column grid
- Show a skeleton button row

**File to edit:** `src/routes/_app/student.$studentId.tsx` — lines 82–84.

**Also add skeletons to:**
- `students.$classId.$gender.tsx` — while the student list loads, show 6 skeleton cards in the grid
- `index.tsx` (dashboard) — show skeleton stat cards while data loads

#### 3.2 — Auto-Detect System Dark Mode

**File:** `src/contexts/theme-context.tsx`

**Fix:** Change the initial state from hardcoded `"light"` to read from `window.matchMedia`:
```ts
// Current (hardcoded):
const [theme, setTheme] = useState<"light" | "dark">("light");

// Fixed (auto-detect):
const [theme, setTheme] = useState<"light" | "dark">(() => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
});
```
Also persist the user's manual preference in `localStorage` so it remembers between sessions.

#### 3.3 — Empty State for Dashboard

**File:** `src/routes/_app/index.tsx`

**What:** When `students.length === 0`, instead of showing charts with zero values, show a friendly welcome card:
- An icon (e.g., `GraduationCap`)
- Text: "No students added yet. Start by adding a class."
- A button linking to `/class/8`

#### 3.4 — Empty State for Student List

**File:** `src/routes/_app/students.$classId.$gender.tsx` — lines 138–142

**Current:** Shows a plain dashed border box with text `"No students yet."`  
**Fix:** Add a centered icon, better message, and an "Add First Student" button inside the empty state box.

#### 3.5 — Page Transition Animations

**What:** Add a subtle fade-in when navigating between pages for a smoother feel.

**How:** Use Tailwind's `animate-in fade-in` classes (from `tw-animate-css` which is already installed) on the `<main>` element in `_app.tsx`. Apply `key={pathname}` to trigger re-animation on route change.

---

### 🟢 PHASE 4 — New Features

#### 4.1 — Global Student Search in Header

**What:** A search input in the `<Header>` component that filters across ALL students.

**How to implement:**
1. Add a `<Search>` icon button in the header (right side, before the mic button)
2. On click, open a `<Command>` dialog (ShadCN `cmdk` is already installed in `package.json`!)
3. Inside the dialog, use `useStudents()` hook to fetch all students and filter by typed name or roll number
4. Clicking a result navigates to `/student/${id}`

**File:** `src/routes/_app.tsx` — `Header()` function (lines 198–270)  
**New file:** `src/components/layout/global-search.tsx`

#### 4.2 — Attendance History Calendar (Per Student)

**What:** On the student profile page, show a visual calendar showing which days the student was present/absent.

**How to implement:**
1. Add a new query in `use-students.ts`: `useStudentAttendanceHistory(studentId)` — queries Firestore `attendance` collection where `studentId == id`
2. Use `react-day-picker` (already installed) to render a calendar
3. Color dates green (present) or show nothing (absent)

**File to add hook:** `src/hooks/use-students.ts`  
**File to add UI:** `src/routes/_app/student.$studentId.tsx` — add a new `<AttendanceHistoryCard>` section after the documents section

#### 4.3 — Student PDF Profile / Report Card

**What:** One-click download of a student's full profile as a PDF.

**How to implement:**
- `jspdf` and `jspdf-autotable` are ALREADY installed.
- Add a `generateStudentProfilePdf(student)` function to `src/lib/pdf.ts`
- The PDF should include: student photo, name, roll number, class, DOB, parents names, address, custom fields list
- Add a "Download Profile PDF" button on the student profile page

**Files to edit:**
- `src/lib/pdf.ts` — add new function `generateStudentProfilePdf`
- `src/routes/_app/student.$studentId.tsx` — add download button

#### 4.4 — Notice Board / Announcements Page

**What:** A new page at `/notices` where the school admin can post announcements.

**How to implement:**
1. Create `src/routes/_app/notices.tsx` — new route file
2. Create a Firestore collection `notices` (or `notices_demo` for demo mode)
3. Add new hooks in `use-students.ts` or a separate `use-notices.ts`: `useNotices()`, `useAddNotice()`, `useDeleteNotice()`
4. UI: A list of notice cards with title, date, and content. Admin can add/delete notices.
5. Add "Notices" link to the sidebar and to the mobile bottom nav (replacing or beside the Mood tab)

**New files:**
- `src/routes/_app/notices.tsx`
- `src/hooks/use-notices.ts`
- `src/components/notices/notice-card.tsx`

#### 4.5 — Floating "Quick Scan" Button (Mobile Only)

**What:** A floating action button (FAB) on mobile screens that opens the attendance scanner directly.

**Why:** Teachers often just want to scan attendance quickly without navigating through menus.

**How to implement:**
- Add a `<button>` fixed at `bottom-20 right-4` (above the bottom nav bar)
- Only visible on mobile: `className="fixed bottom-20 right-4 md:hidden ..."`
- Uses a `ScanFace` icon from lucide-react
- `onClick` navigates to `/attendance`
- Styled as a circular, gradient primary-colored button with a shadow

**File to edit:** `src/routes/_app.tsx` — add inside `AppLayout()` render

---

## 📋 Implementation Order (Recommended)

| # | Task | File(s) | Effort | Priority |
|---|---|---|---|---|
| 1 | Mobile bottom navigation bar | `_app.tsx`, new `mobile-nav.tsx` | Medium | 🔴 Critical |
| 2 | Fix student profile buttons on mobile | `student.$studentId.tsx` | Small | 🔴 Critical |
| 3 | Attendance table horizontal scroll | `attendance.$classId.tsx` | Tiny | 🔴 Critical |
| 4 | Back buttons → proper touch targets | `student.$studentId.tsx`, `students.$classId.$gender.tsx` | Small | 🟠 High |
| 5 | Skeleton loading states | `student.$studentId.tsx`, `students.$classId.$gender.tsx`, `index.tsx` | Medium | 🟠 High |
| 6 | Auto dark mode detection | `contexts/theme-context.tsx` | Tiny | 🟡 Medium |
| 7 | Empty states (dashboard + student list) | `index.tsx`, `students.$classId.$gender.tsx` | Small | 🟡 Medium |
| 8 | Page transition animations | `_app.tsx` | Tiny | 🟡 Medium |
| 9 | Global search (Command dialog) | `_app.tsx`, new `global-search.tsx` | Medium | 🟢 Feature |
| 10 | Student PDF profile download | `lib/pdf.ts`, `student.$studentId.tsx` | Medium | 🟢 Feature |
| 11 | Attendance history calendar | `use-students.ts`, `student.$studentId.tsx` | Large | 🟢 Feature |
| 12 | Floating "Quick Scan" FAB | `_app.tsx` | Tiny | 🟢 Feature |
| 13 | Notice Board page | new `notices.tsx`, `use-notices.ts` | Large | 🟢 Feature |

---

## 🏗️ Files That Will Be Created (New)

| File | Purpose |
|---|---|
| `src/components/layout/mobile-nav.tsx` | Mobile bottom navigation component |
| `src/components/layout/global-search.tsx` | Command-palette search dialog |
| `src/components/layout/student-profile-skeleton.tsx` | Skeleton loader for student profile |
| `src/components/notices/notice-card.tsx` | Individual notice display card |
| `src/hooks/use-notices.ts` | Firestore hooks for notice board |
| `src/routes/_app/notices.tsx` | Notice board route/page |

---

## 🏗️ Files That Will Be Modified (Existing)

| File | What Changes |
|---|---|
| `src/routes/_app.tsx` | Add MobileNav, FAB, hide sidebar on mobile, add Global Search |
| `src/routes/_app/index.tsx` | Add empty state, skeleton loaders, tap animation |
| `src/routes/_app/student.$studentId.tsx` | Fix buttons, add skeleton, add PDF download, add attendance calendar |
| `src/routes/_app/students.$classId.$gender.tsx` | Better back button, better empty state, skeleton cards |
| `src/routes/_app/attendance.$classId.tsx` | Wrap table in scroll container |
| `src/contexts/theme-context.tsx` | Auto-detect system dark mode, persist to localStorage |
| `src/lib/pdf.ts` | Add generateStudentProfilePdf() function |
| `src/hooks/use-students.ts` | Add useStudentAttendanceHistory() hook |

---

## 🎨 Design Tokens Already Available (Don't Recreate)

The `styles.css` already defines these — use them everywhere:

```css
bg-gradient-primary     → Purple gradient (primary to purple)
bg-gradient-subtle      → Subtle background gradient
shadow-elegant          → Blue-tinted deep shadow
shadow-soft             → Soft blue-tinted shadow
text-gradient-primary   → Gradient text effect
```

Key colors (from Tailwind v4 `@theme inline`):
- `bg-primary` / `text-primary` → Purple brand color
- `bg-muted` / `text-muted-foreground` → Subtle backgrounds
- `bg-card` → Card surface color
- `border-border` → Border color
- `text-foreground` → Main text color

---

## ⚠️ Important Notes & Cautions

1. **Never edit `routeTree.gen.ts`** — it is auto-generated by TanStack Router on every save. Any changes will be overwritten.
2. **The `$` in filenames is intentional** — `attendance.$classId.tsx` means the URL has a dynamic segment `:classId`. This is TanStack Router's file-based routing convention.
3. **Demo mode vs Live mode** — All Firestore calls go through `getCollectionName(collection, isDemoMode)` in `lib/collections.ts`. Always use this when creating new Firestore queries. Never hardcode collection names.
4. **SSR awareness** — This app runs on Cloudflare Workers with SSR. Any code that uses browser APIs (`window`, `navigator`, `document`) must be guarded with `typeof window === "undefined"` checks, especially in hooks.
5. **jsPDF is already installed** — Do not install it again. It is in `package.json` as `"jspdf": "^4.2.1"` and `"jspdf-autotable": "^5.0.7"`.
6. **cmdk is already installed** — The `Command` component for global search is available as `"cmdk": "^1.1.1"` and the ShadCN `ui/command.tsx` component should already exist in `components/ui/`.

---

*Plan created: 18 May 2026 | GHS Kotabagi Student Portal*
