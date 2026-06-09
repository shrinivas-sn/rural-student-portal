# GHS Kotabagi — Complete Application Context

> **Purpose of this document:** Give any AI assistant or new developer a complete, accurate understanding of this application without needing to read any source code. Every architectural decision, data flow, gotcha, and critical rule is documented here.

---

## 1. What Is This App?

**GHS Kotabagi Student Portal** is a web application built for **Government High School, Kotabagi** — a rural school in Karnataka, India. It digitises the school's entire student management workflow.

### Problem It Solves
Rural schools in India still rely on paper registers for attendance, printed forms for student profiles, and word-of-mouth for school announcements. This app replaces all three with:
- **AI-powered face recognition** for marking attendance (no manual roll-call).
- **Digital student profiles** with photos, demographics, custom fields, and downloadable PDFs.
- **A notice board** for school-wide announcements.
- **A parent/student portal** where parents can check their child's attendance from their phone.

### Who Uses It
| User Type | How They Access | What They Can Do |
|---|---|---|
| **Principal (Admin)** | Google Sign-In on the main app | Everything — manage students, staff, attendance, notices, reports, promote students |
| **Teacher** | Google Sign-In (added by Admin) | Mark attendance, edit students in assigned classes, post notices |
| **Student / Parent** | Roll Number + Date of Birth on `/student-login` | Read-only — view attendance calendar, student profile, school notices |

---

## 2. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework** | TanStack Start (React 19 + TanStack Router) | Full-stack SSR framework. Vite-based. |
| **Build Tool** | Vite 7 via `@lovable.dev/vite-tanstack-config` | Custom Lovable preset bundles TanStack Start, React, Tailwind, Cloudflare, and path aliases. **Do NOT add these plugins manually — they are already included.** |
| **Runtime** | Bun | Used for `bun run dev`, `bun run build`. Node-compatible. |
| **Styling** | Tailwind CSS v4 | Global styles in `src/styles.css`. Uses CSS variables for theming. |
| **UI Components** | Radix UI primitives + shadcn/ui pattern | Located in `src/components/ui/`. All components use Radix + `class-variance-authority`. |
| **Icons** | Lucide React | Consistent icon set throughout the app. |
| **Database** | Firebase Firestore | Client-side SDK (v12). No backend/API server — all reads/writes happen directly from the browser. |
| **Auth** | Firebase Google Auth (staff) / Custom sessionStorage auth (students) | Two completely independent auth systems. |
| **Image Storage** | Cloudinary | Unsigned uploads via `student_uploads` preset. Images compressed client-side before upload. |
| **AI / Face Detection** | face-api.js | Runs entirely in the browser. Models loaded from a CDN. No server-side ML. |
| **PDF Generation** | jspdf + jspdf-autotable | Client-side PDF creation for student profiles and monthly attendance registers. |
| **State Management** | TanStack Query (React Query v5) | All server state is managed through query keys. Firestore `onSnapshot` listeners pipe realtime updates into the query cache. |
| **Deployment** | Cloudflare Workers (via `@cloudflare/vite-plugin`) | SSR on Cloudflare's edge network. Hosting via Lovable platform. |
| **PWA** | manifest.json + IndexedDB Firestore persistence | App is installable on mobile. Firestore has offline persistence enabled via `enableIndexedDbPersistence`. |
| **Localization** | `react-i18next` + custom translation loader | UI localization (English/Kannada) with preferences saved to localStorage. |
| **Holiday API** | Calendarific API | Fetches national holidays via a secure server function (`fetchIndianHolidaysServer`). |

---

## 3. Project Structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui primitives (Button, Dialog, Card, etc.)
│   ├── attendance/       # AttendanceScanner (face-api camera component)
│   ├── auth/             # SignInDialog (Google sign-in popup)
│   ├── common/           # FormField, PageHeader, StatCard, StatusBadge, LanguageToggle, OfflineBanner
│   ├── layout/           # GlobalSearch, MobileNav (bottom tab bar for staff)
│   ├── mood/             # MoodMonitor (expression detection camera)
│   ├── student/          # AttendanceCard, ShareAttendanceModal (student portal components)
│   ├── students/         # AttendanceHistory, FaceScanDialog, PromoteDialog, DeleteButton, etc.
│   └── tour/             # AppTourDialog (in-app user guide)
├── contexts/
│   ├── auth-context.tsx           # Staff auth (Google Firebase Auth + RBAC + assignedClasses)
│   ├── student-auth-context.tsx   # Student auth (Roll + DOB + sessionStorage)
│   └── theme-context.tsx          # Dark/Light mode toggle
├── hooks/
│   ├── use-students.ts        # CRUD hooks for student records (demo/recruiter-aware)
│   ├── use-student-data.ts    # Read-only hooks for Student Portal (always real data, includes useStudentMarks)
│   ├── use-marks.ts           # CRUD hooks for test marks & stats (demo/recruiter-aware)
│   ├── use-notices.ts         # CRUD hooks for notice board (demo/recruiter-aware)
│   ├── use-staff-roles.ts     # CRUD hooks for staff_roles collection (always real)
│   ├── use-class-assignments.ts # CRUD hooks for class teacher assignments (main/substitute)
│   ├── use-school-calendar.ts # CRUD hooks for school calendar (holidays, events)
│   ├── use-voice-command.ts   # Browser SpeechRecognition for voice commands
│   ├── use-idle-timeout.ts    # Auto sign-out after 30 min inactivity
│   ├── use-online-status.ts   # Network status detection for offline badge
│   ├── use-recruiter-mode.ts  # Recruiter sandbox mode detection (?mode=recruiter)
│   └── use-mobile.tsx         # Responsive breakpoint detection
├── i18n/
│   ├── index.ts               # i18next config (English & Kannada UI translations)
│   └── locales/
│       ├── en.json            # English translations
│       └── kn.json            # Kannada translations
├── lib/
│   ├── firebase.ts       # Firebase app init, Firestore offline persistence, bootstrap admin list
│   ├── collections.ts    # getCollectionName() — demo / recruiter / live collection routing
│   ├── types.ts           # Student, AttendanceRecord, CustomField, TestRecord, etc.
│   ├── face-api.ts        # Lazy model loading (attendance: 3 models, mood: 5 models)
│   ├── cloudinary.ts      # Image upload + client-side compression
│   ├── date-format.ts     # Indian date display (dd/MM/yyyy) — never for Firestore keys
│   ├── attendance-utils.ts # Attendance card data utilities
│   ├── calendar-utils.ts  # Calendar helper functions (month/day calculations)
│   ├── pdf-student.ts     # Student profile PDF generation
│   ├── pdf-monthly.ts     # Monthly attendance register PDF
│   ├── pdf-report-card.ts # Progress report card PDF generation
│   ├── pdf.ts             # Shared PDF utilities
│   ├── csv.ts             # CSV import/export (PapaParse, quotes: true for safe commas)
│   ├── fuzzy-match.ts     # Fuzzy search matching (used by GlobalSearch)
│   ├── recruiter-seed.ts  # Seed data for recruiter sandbox mode
│   ├── tour-data.ts       # App tour slide content
│   ├── error-capture.ts   # Global error handling
│   ├── error-page.ts      # Error boundary page
│   └── utils.ts           # cn() — Tailwind class merger
├── routes/
│   ├── __root.tsx         # Root layout — wraps everything in providers (see Section 4)
│   ├── _app.tsx           # Staff layout — sidebar + header + mobile nav
│   ├── _app/              # Staff pages (nested under _app layout)
│   │   ├── index.tsx              # Staff dashboard
│   │   ├── class.$classId.tsx     # Single class view (student list)
│   │   ├── student.$studentId.tsx # Individual student profile (view/edit, face scan, docs)
│   │   ├── students.$classId.$gender.tsx # Filtered student list by class + gender
│   │   ├── attendance.tsx         # Attendance layout
│   │   ├── attendance.index.tsx   # Class selector for marking attendance
│   │   ├── attendance.$classId.tsx # Face-scan attendance page for a class
│   │   ├── bulk-edit.$classId.tsx # Spreadsheet-style bulk editing
│   │   ├── calendar.tsx           # School calendar (holidays, events, API sync)
│   │   ├── class-assignments.tsx  # Class teacher assignment management (Admin)
│   │   ├── marks.tsx              # Test Marks layout shell
│   │   ├── marks.index.tsx        # Test records list & class stats
│   │   ├── marks.$classId.tsx     # Spreadsheet-style marks entry grid
│   │   ├── mood.tsx               # Class Mood Monitor
│   │   ├── notices.tsx            # Notice Board (CRUD, class-target restricted for teachers)
│   │   ├── reports.tsx            # Attendance reports + PDF download
│   │   └── staff.tsx              # Staff Management (Admin only)
│   ├── student-login.tsx  # Student/Parent login page
│   ├── student.tsx        # Student layout — header + bottom nav
│   └── student/           # Student pages (nested under student layout)
│       ├── index.tsx              # Student dashboard (attendance %)
│       ├── attendance.tsx         # Attendance calendar view
│       ├── profile.tsx            # Read-only student profile + PDF download
│       ├── notices.tsx            # Read-only notice board
│       └── results.tsx            # Read-only test results & Report Card PDF download
├── services/
│   └── calendarific.ts    # Secure Server Function to fetch holidays from Calendarific
└── styles.css             # Global CSS + Tailwind config + CSS variables
```

---

## 4. Architecture: Provider Hierarchy

The entire app is wrapped in a strict provider order inside `__root.tsx`:

```
QueryClientProvider          ← TanStack Query cache
  └─ ThemeProvider           ← Dark/Light mode
       └─ AuthProvider       ← Staff Firebase Auth + RBAC
            └─ StudentAuthProvider  ← Student sessionStorage auth
                 └─ Outlet   ← TanStack Router renders the matched route here
                 └─ Toaster  ← Sonner toast notifications
```

**Critical rule:** `AuthProvider` and `StudentAuthProvider` are siblings in terms of state. They share ZERO data. Changing one must never affect the other.

---

## 5. Routing Architecture

The app uses TanStack Router's **layout route** pattern to split into two completely isolated portals:

### Staff Portal (inside `_app.tsx` layout)
- All routes under `_app/` are wrapped in the staff sidebar, header, and mobile nav.
- The dashboard `/` is the default landing page.
- Protected by staff auth — but NOT with a hard redirect. Instead, the app always loads in "Demo Mode" (read-only with demo data) and staff can optionally sign in for real data access.

### Student Portal (inside `student.tsx` layout)
- All routes under `student/` are wrapped in a mobile-first layout with a sticky header and bottom navigation.
- Protected by student auth — if no session exists, the layout redirects to `/student-login`.
- Completely independent from the staff portal.

### How a user reaches the Student Portal
1. From the staff app sidebar → there's a permanent "Student / Parent Portal →" link at the bottom.
2. Direct URL: `[domain]/student-login`
3. Via WhatsApp link or QR code shared by the teacher.

---

## 6. Data Architecture (Firestore)

### Collections

| Collection | Demo Variant | Recruiter Variant | Used By | Purpose |
|---|---|---|---|---|
| `students` | `demo_students` | `recruiter_students` | Staff + Student Portal | All student records (name, roll, DOB, class, gender, photo, custom fields, face descriptor) |
| `attendance` | `demo_attendance` | `recruiter_attendance` | Staff + Student Portal | Individual attendance records (studentId, date, status, method) |
| `notices` | `demo_notices` | `recruiter_notices` | Staff + Student Portal | School announcements (title, body, pinned, targetClass, createdAt, createdBy) |
| `marks` | `demo_marks` | `recruiter_marks` | Staff + Student Portal | Scores entered for class tests (classId, subject, testName, totalMarks, date, scores map, absents) |
| `school_calendar` | `demo_school_calendar` | `recruiter_school_calendar` | Staff only | School calendar entries (holidays, events, exam dates) |
| `class_assignments` | — | — | Staff only | Class teacher assignments (classId, mainTeacher, substituteTeacher) |
| `staff_roles` | ❌ **Never prefixed** | ❌ **Never prefixed** | Staff only | Admin/Teacher email whitelist (email, name, role, addedBy, addedAt) |

### The Three Data Modes — CRITICAL

This is the most important architectural concept in the app. There are **three** completely isolated data environments:

1. **Demo Mode** — When no one is signed in. All reads/writes go to `demo_*` collections. Default state for visitors.
2. **Live Mode** — When a staff member signs in via Google. All reads/writes go to the real collections (`students`, `attendance`, `notices`, etc.).
3. **Recruiter Mode** — Activated via `?mode=recruiter` URL parameter. All reads/writes go to `recruiter_*` collections. An isolated sandbox for demos/presentations. Seeded with sample data from `lib/recruiter-seed.ts`.

The switch is controlled by a single function: `getCollectionName(baseName, isDemoMode, isRecruiter)` in `lib/collections.ts`:
- `isRecruiter === true` → returns `recruiter_${baseName}`
- `isDemoMode === true` → returns `demo_${baseName}`
- Otherwise → returns `baseName` (live)

**Every staff-side hook** (`use-students.ts`, `use-notices.ts`, `use-school-calendar.ts`) calls `useAuth()` to get `isDemoMode` and `isRecruiter`, then passes both to `getCollectionName()`.

**The student portal hooks** (`use-student-data.ts`) **NEVER** use `getCollectionName()` or `useAuth()`. They hardcode the real collection names (`"students"`, `"attendance"`, `"notices"`). Students always see real data regardless of which mode staff are in.

### ⚠️ Rules That Must NEVER Be Broken
- `staff_roles` and `class_assignments` are ALWAYS the real collection — never demo/recruiter-prefixed.
- Student portal hooks must NEVER import `useAuth()` or `getCollectionName()`.
- Firestore date keys are always stored as `"yyyy-MM-dd"` (ISO) — never `"dd/MM/yyyy"`.
- Display dates use `formatIndianDate()` from `lib/date-format.ts` — never raw ISO strings shown to users.

---

## 7. Authentication — Two Separate Systems

### System 1: Staff Auth (`auth-context.tsx`)
- **Method:** Google Sign-In via Firebase Auth (`signInWithPopup`).
- **Role check:** After sign-in, the app queries `staff_roles` for the user's email.
  - If found → user gets the role from that document (`"admin"` or `"teacher"`).
  - If not found but `staff_roles` is completely empty and the email is in the `AUTHORIZED_EMAILS` bootstrap list → auto-creates the first admin record (one-time bootstrap).
  - If not found and not in bootstrap list → access denied, user is signed out.
- **State:** `user` (Firebase User object), `role` ("admin" | "teacher" | null), `isDemoMode` (boolean).
- **Security:** Auto sign-out after 30 minutes of inactivity (`use-idle-timeout.ts`).

### System 2: Student Auth (`student-auth-context.tsx`)
- **Method:** Custom. No Firebase Auth. Queries Firestore directly.
- **Credentials:** Class (8/9/10) + Roll Number + Date of Birth.
- **Verification:** Runs a Firestore query: `where("standard", "==", classId), where("rollNumber", "==", rollNumber), where("dob", "==", dob)`.
- **Session:** Stored in `sessionStorage` (key: `ghs_student_session`). Survives page refresh but clears when the browser tab is closed.
- **State:** `session` (StudentSession | null), `isLoggedIn` (boolean).
- **⚠️ Important:** This context has zero knowledge of the staff `AuthProvider`. They must never be coupled.

---

## 8. Feature Details

### 8.1 AI Face Attendance
- Uses `face-api.js` running entirely in the browser.
- Lazy-loads only 3 models for attendance (TinyFaceDetector, FaceLandmark68, FaceRecognition).
- Face descriptors (128-dimensional float arrays) are stored in each student's Firestore document (`faceDescriptor` field).
- Teacher opens the camera → each detected face is compared against stored descriptors → match threshold: `0.6` → auto-marks "Present".
- Route: `/_app/attendance/$classId`

### 8.2 Class Mood Monitor
- Same `face-api.js` but loads 5 models (adds SSD-MobileNet and FaceExpression).
- Detects facial expressions (happy, sad, angry, surprised, neutral, etc.) in real-time.
- Route: `/_app/mood`

### 8.3 Voice Commands (`use-voice-command.ts`)
- Uses the browser's native `SpeechRecognition` API.
- Supported commands: "Start Attendance", "Stop Attendance", "Start Mood Monitor", "Go to Dashboard", "Download 8th Class Report", etc.
- Activated via mic button in the staff header.

### 8.4 Student Profile Management
- Full CRUD: Add, Edit, Delete students. Includes a toggleable **View Mode** (premium read-only display with gender-based gradient headers, clean summary grid, and parent WhatsApp shortcuts) and **Edit Mode** (interactive input forms).
- **Optional Face Scan:** Saving profiles is not blocked by missing face descriptors. Face scans can be captured during creation or added at any later time.
- Fields: name, rollNumber, dob, standard (8/9/10), gender, address, fatherName, motherName, profilePicUrl, customFields[], documents[], faceDescriptor[].
- **Face Scan Dialog:** Captures a face photo and extracts the 128-dim face descriptor for attendance matching. Capturing a scan automatically switches the page into Edit Mode.
- **Profile Photo:** Uploaded to Cloudinary, compressed client-side first (max 300px, 60% quality).
- **Bulk Edit** (`bulk-edit.$classId.tsx`): Spreadsheet-style editing for an entire class at once.
- **Promote Students** (Admin only): Moves all students to the next class (8→9, 9→10, 10→graduated).

### 8.5 Notice Board
- CRUD for school announcements. Admins can post to any class target or "all". Teachers with assigned classes are restricted to posting notices only targeting their specific assigned classes.
- Supports pinning (pinned notices float to top).
- Visible to both staff and student portal users.
- Demo mode uses `demo_notices`; student portal always reads real `notices`.

### 8.6 Reports
- Monthly attendance summary by class.
- PDF download: monthly attendance register (jspdf-autotable).
- Student profile PDF: individual profile card with photo (jspdf).
- Route: `/_app/reports`

### 8.7 Staff Management (Admin Only)
- Admin can add/remove/update staff members.
- Each staff member has: email, name, role (admin/teacher).
- Collection: `staff_roles` — always real, never demo-prefixed.
- Route: `/_app/staff`

### 8.8 Global Search
- `Ctrl+K` or click the search bar → opens a command palette dialog.
- Searches across student names.
- Component: `components/layout/global-search.tsx`

### 8.9 PWA / Offline Support
- `manifest.json` in `public/` enables "Add to Home Screen" on mobile.
- Firestore's `enableIndexedDbPersistence` caches data locally for offline reading.
- Network status indicator in the header shows "Offline" badge when disconnected.

### 8.10 Dark / Light Theme
- Managed via `theme-context.tsx` using `next-themes`.
- Toggle button in the staff header.
- CSS variables switch based on `data-theme` attribute.

### 8.11 Class Teacher Assignments (Admin Only)
- Admin assigns a **Main Teacher** (limited to 1 class) and a **Substitute Teacher** (can cover multiple classes) for each class (8, 9, 10).
- When a teacher logs in, `auth-context.tsx` reads their `assignedClasses` and automatically filters the student list and notice posting targets to only their assigned classes.
- Collection: `class_assignments` — always real, never demo/recruiter-prefixed.
- Route: `/_app/class-assignments`
- Hook: `hooks/use-class-assignments.ts`

### 8.12 School Calendar
- Manage school holidays, events, and exam dates.
- Staff can add/edit/delete calendar entries.
- **External Holiday Sync**: Admins can fetch Indian national holidays for a selected year from the Calendarific API and sync them directly into the calendar. Call is executed on the server side via the `fetchIndianHolidaysServer` Server Function to hide/protect the API key.
- Route: `/_app/calendar`
- Hook: `hooks/use-school-calendar.ts`
- Service: `services/calendarific.ts`
- Utility: `lib/calendar-utils.ts`

### 8.13 Recruiter Sandbox Mode
- Activated via `?mode=recruiter` URL parameter (detected by `hooks/use-recruiter-mode.ts`).
- All data is routed to `recruiter_*` Firestore collections — completely isolated from live and demo data.
- Seeded with sample data from `lib/recruiter-seed.ts` so the sandbox is never empty.
- Useful for product demos and presentations without touching real school data.

### 8.14 Share Attendance via WhatsApp
- Teachers can share a student's monthly attendance summary directly to their parent's WhatsApp number.
- Component: `components/student/share-attendance-modal.tsx`
- Generates a visual attendance card (`components/student/attendance-card.tsx`) with stats.
- Utility: `lib/attendance-utils.ts`

### 8.15 Test Marks & Academic Results (F6)
- **Teacher Grade Book (Staff Portal)**: Grid entry screen (optimized for mobile) located at `/_app/marks`. Allows entering scores, toggling student absence status, validating scores against the max marks bounds, and computing live statistics (Class Average, Highest/Lowest Marks, and Pass Rate) as values are typed.
- **Student Performance Dashboard**: Read-only view under `/student/results` showing subject-wise progress bars, comparison overlays against class averages (+/- points), and performance grade bands (`Distinction`, `First Class`, `Pass`, `Fail`, `Absent`).
- **PDF Report Cards**: Generates a progress report card compiling student information, marks history, and consolidated attendance figures using jsPDF + jsPDF-AutoTable.
- Routes: `/_app/marks.tsx`, `/_app/marks.index.tsx`, `/_app/marks.$classId.tsx`, `/student/results.tsx`
- Hooks: `hooks/use-marks.ts` (staff CRUD & stats), `hooks/use-student-data.ts` (`useStudentMarks`)
- Helper: `lib/pdf-report-card.ts`

---

## 9. Browser API Safety Rules

The app runs with SSR on Cloudflare Workers. Browser APIs don't exist during server rendering. Every usage of `window`, `document`, `navigator`, `sessionStorage`, `localStorage`, `SpeechRecognition`, or `canvas` MUST be guarded:

```typescript
// ✅ Correct
if (typeof window === "undefined") return;

// ✅ Correct — in useEffect (always client-side)
useEffect(() => { /* safe to use browser APIs */ }, []);

// ❌ WRONG — will crash during SSR
const x = window.innerWidth;
```

This is enforced throughout the codebase. Any new code touching browser APIs must follow this pattern.

---

## 10. Date Handling — A Common Source of Bugs

| Context | Format | Example |
|---|---|---|
| Firestore document keys / query values | `yyyy-MM-dd` | `"2026-05-23"` |
| Firestore month keys | `yyyy-MM` | `"2026-05"` |
| User-facing display (UI, PDFs) | `dd/MM/yyyy` | `"23/05/2026"` |
| DOB input (student login) | `yyyy-MM-dd` (HTML date picker default) | `"2010-05-22"` |

**Rule:** Never display raw ISO dates to users. Always pass through `formatIndianDate()` or `formatDateDisplay()` from `lib/date-format.ts`.

**Rule:** Never store `dd/MM/yyyy` in Firestore. Queries will break because string comparison on `"23/05/2026"` doesn't sort correctly.

---

## 11. Destructive Action Safety

**Any one-click destructive action MUST have an `AlertDialog` confirmation.** This is a firm project rule. Examples:
- Deleting a student → AlertDialog: "Are you sure?"
- Signing out → AlertDialog: "You will be switched back to Demo Mode."
- Student portal logout → AlertDialog confirmation.
- Promoting students → AlertDialog with class details.

Never add a direct `onClick={delete}` without a confirmation dialog.

---

## 12. Image Handling (Cloudinary)

- **Cloud Name:** `dvkyuijdp`
- **Upload Preset:** `student_uploads` (unsigned)
- Profile photos are compressed client-side before upload: max 300px width, 60% JPEG quality.
- The returned `secure_url` is stored in the student's `profilePicUrl` field in Firestore.
- Download URLs use Cloudinary's `fl_attachment` transformation.

---

## 13. Key Configuration Files

| File | Purpose |
|---|---|
| `vite.config.ts` | Minimal — delegates to `@lovable.dev/vite-tanstack-config`. **Do not add duplicate plugins.** |
| `src/lib/firebase.ts` | Firebase project config, singleton initialisation, `AUTHORIZED_EMAILS` bootstrap list. |
| `src/lib/collections.ts` | Single function `getCollectionName()` that controls demo vs real data. |
| `wrangler.jsonc` | Cloudflare Workers deployment config. |
| `public/manifest.json` | PWA manifest (app name, icons, theme colour). |
| `.gitignore` | Includes `src/routeTree.gen.ts` — this file is auto-generated by TanStack Router and MUST NOT be committed. |

---

## 14. Common Pitfalls & Gotchas

1. **`routeTree.gen.ts` is auto-generated.** Never edit it manually. It's in `.gitignore`. If you see type errors in routes, run `bun run dev` to regenerate it.

2. **TanStack Router index routes resolve WITHOUT trailing slash.** The route for `student/index.tsx` is `/student`, NOT `/student/`. All `navigate({ to: ... })` calls must use `/student` not `/student/`.

3. **`staff_roles` is never demo-prefixed.** If you accidentally route it through `getCollectionName()`, admins in demo mode won't be able to manage staff.

4. **Student portal hooks must never import `useAuth()`.** The student portal has no concept of demo mode. If you import `useAuth()` in student code, it will break because the student pages don't have the staff auth context values they expect.

5. **Face descriptors are stored as `number[]` in Firestore.** They are 128-element float arrays. If you serialize/deserialize them incorrectly (e.g., as strings), face matching will silently fail.

6. **Cloudinary upload is unsigned.** The `student_uploads` preset must be configured as "unsigned" in the Cloudinary dashboard. If someone changes it to "signed", all photo uploads will break.

7. **The `@lovable.dev/vite-tanstack-config` package includes TanStack Start, React, Tailwind, Cloudflare, and path alias plugins.** Adding any of these manually in `vite.config.ts` will cause duplicate plugin errors at build time.

8. **`useEffect` dependency arrays and derived query keys.** In `useStudents` and `useNotices`, do NOT pass the derived `key` array directly into the `useEffect` dependency array. Because React compares arrays by reference, it will cause the Firestore `onSnapshot` listener to tear down and recreate on every render (which locks the app into serving stale IndexedDB offline cache data). Instead, pass the individual primitive dependencies (e.g. `isDemoMode`, `isRecruiter`, etc.) and exclude the `key` array.

---

## 15. Firestore Security Consideration

Currently, Firestore security rules are NOT heavily locked down (common for MVP stage). In a production hardening phase:
- `staff_roles` should only be readable/writable by admins.
- `students`, `attendance`, `notices` should be readable by anyone (for the student portal) but writable only by authenticated staff.
- `demo_*` collections should be readable/writable by anyone (they contain only sample data).

---

## 16. Future Plans (Not Yet Implemented)

1. **Kannada Translation for Dynamic Content** — UI translation for static text is already fully implemented using `react-i18next` (stored in `localStorage`). Translating dynamic, user-entered database content (student profiles, notices) is postponed.
2. **Print-Friendly Styles (`@media print`)** — Postponed because dedicated PDF downloads already exist.
3. **Custom Domain Routing** — Using separate domains for staff vs student portals. Can be done via Cloudflare Page Rules (zero code change) or `VITE_PORTAL_MODE` environment variable.

---

## 17. Quick Reference — File → Feature Map

| Feature | Key Files |
|---|---|
| Staff Auth + RBAC | `contexts/auth-context.tsx`, `lib/firebase.ts`, `hooks/use-staff-roles.ts` |
| Student Auth | `contexts/student-auth-context.tsx` |
| Demo/Live/Recruiter Data Switch | `lib/collections.ts`, `hooks/use-recruiter-mode.ts` |
| Face Attendance | `lib/face-api.ts`, `components/attendance/attendance-scanner.tsx` |
| Mood Monitor | `lib/face-api.ts`, `components/mood/mood-monitor.tsx` |
| Student CRUD | `hooks/use-students.ts`, `lib/types.ts`, `routes/_app/student.$studentId.tsx` |
| Student Portal Data | `hooks/use-student-data.ts` |
| Notice Board | `hooks/use-notices.ts`, `routes/_app/notices.tsx` |
| Voice Commands | `hooks/use-voice-command.ts` |
| PDF Generation | `lib/pdf-student.ts`, `lib/pdf-monthly.ts`, `lib/pdf-report-card.ts`, `lib/pdf.ts` |
| Image Upload | `lib/cloudinary.ts` |
| Date Formatting | `lib/date-format.ts` |
| Theme | `contexts/theme-context.tsx`, `styles.css` |
| Global Search | `components/layout/global-search.tsx`, `lib/fuzzy-match.ts` |
| App Tour / User Guide | `lib/tour-data.ts`, `components/tour/app-tour-dialog.tsx` |
| Staff Management | `routes/_app/staff.tsx`, `hooks/use-staff-roles.ts` |
| Bulk Edit | `routes/_app/bulk-edit.$classId.tsx` |
| Promote Students | `components/students/promote-dialog.tsx` |
| Class Teacher Assignments | `routes/_app/class-assignments.tsx`, `hooks/use-class-assignments.ts` |
| School Calendar | `routes/_app/calendar.tsx`, `hooks/use-school-calendar.ts`, `lib/calendar-utils.ts` |
| Holiday API Sync | `services/calendarific.ts`, `routes/_app/calendar.tsx` |
| Recruiter Sandbox | `hooks/use-recruiter-mode.ts`, `lib/recruiter-seed.ts`, `lib/collections.ts` |
| Share Attendance (WhatsApp) | `components/student/share-attendance-modal.tsx`, `components/student/attendance-card.tsx`, `lib/attendance-utils.ts` |
| Network Status | `hooks/use-online-status.ts` |
| Test Marks Entry & Stats | `hooks/use-marks.ts`, `routes/_app/marks.tsx`, `routes/_app/marks.index.tsx`, `routes/_app/marks.$classId.tsx` |
| Student Results Dashboard | `routes/student/results.tsx`, `hooks/use-student-data.ts` (`useStudentMarks`) |
| English / Kannada Toggle | `i18n/index.ts`, `components/common/language-toggle.tsx`, `routes/__root.tsx` |


