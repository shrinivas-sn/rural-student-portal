# 🎓 Student / Parent Portal — Development Plan
**Date:** 23 May 2026
**App:** Rural Student Portal (GHS Kotabagi)
**Goal:** Give students and parents a simple, read-only portal to check their own attendance, profile, and school notices — accessible from any phone without downloading an app.

---

## 🧠 Core Design Principles

### 1. Complete Separation from the Staff App
The student portal runs inside the **same codebase and same deployment** — but uses a completely **separate route layout** (`_student.tsx`) that is isolated from the staff layout (`_app.tsx`). This means:
- Zero risk of breaking any existing teacher/admin features.
- Shared components (like cards, buttons, themes) are reused, but pages are independent.
- One deployment serves both teacher and student portals.

### 2. No Google Login Required
Rural students and parents often don't have Gmail accounts. Instead of Google Auth, students log in using:
- **Roll Number** (their unique ID in the school)
- **Date of Birth** (acts as a simple password they already know)
- **Class selection** (dropdown: 8, 9, or 10)

This combination is unique per student and requires zero setup from the teacher.

### 3. Read-Only by Default
Students/parents can **view** data but **never modify** it. All write operations (editing profiles, marking attendance, posting notices) remain exclusive to the staff portal.

### 4. Scalable Architecture
The portal is designed so that future features (exam marks, homework, fee tracking) can be added as new route files under `_student/` without touching any existing code.

---

## 📁 Route Structure

```
src/routes/
├── __root.tsx              ← Shared root (unchanged)
├── _app.tsx                ← Staff layout (unchanged, untouched)
├── _app/                   ← All staff pages (unchanged)
├── _student.tsx            ← NEW: Student layout (sidebar/header for students)
├── _student/
│   ├── index.tsx           ← Student Dashboard (attendance overview)
│   ├── profile.tsx         ← My Profile (read-only view)
│   ├── attendance.tsx      ← Full attendance history (calendar view)
│   └── notices.tsx         ← School notices (read-only)
└── student-login.tsx       ← NEW: Public login page (no auth required)
```

### Why This Structure?
- `_student.tsx` is a **separate layout** from `_app.tsx` — they share nothing except the root shell and design tokens.
- Adding a new student feature = adding one file inside `_student/` — nothing else changes.
- The login page is a standalone route outside both layouts.

---

## 🔐 Authentication Flow

### How Students Log In:
1. Student opens the app and sees a **landing page** with two buttons: "Staff Login" and "Student / Parent Login".
2. Clicking "Student / Parent Login" opens the `student-login.tsx` page.
3. Student selects their **Class** (8, 9, 10), enters their **Roll Number**, and their **Date of Birth**.
4. The app queries Firestore: *"Find a student where class = X, rollNumber = Y, dob = Z"*.
5. If found → redirect to the student dashboard. If not → show an error.

### Security:
- No Firebase Auth involved — this is a simple Firestore lookup.
- Student session is stored in React state + `sessionStorage` (cleared on tab close).
- Students can only read documents filtered by their own `studentId`.
- No tokens, no passwords to manage — just data the student already knows.

### Context Structure:
```
src/contexts/student-auth-context.tsx
├── studentId: string | null
├── student: Student | null     ← Full student record
├── isLoggedIn: boolean
├── login(class, roll, dob)     ← Firestore lookup
└── logout()                    ← Clears session
```

This is a **completely separate context** from `auth-context.tsx` (staff). They do not share any state. No changes to the staff auth system.

---

## 📱 Pages to Build

### Phase 1 — MVP (Build First)

#### 1. Landing Page Update
- Modify the current root or create a simple `/` landing page with two clear entry points:
  - **"I am a Teacher / Principal"** → Goes to existing staff login
  - **"I am a Student / Parent"** → Goes to `student-login.tsx`
- Clean, welcoming design with the school logo.

#### 2. Student Login Page (`student-login.tsx`)
- Three fields: Class (dropdown), Roll Number (input), Date of Birth (date picker)
- "Login" button → Firestore query → redirect or error
- No registration needed — teachers already entered all student data.

#### 3. Student Dashboard (`_student/index.tsx`)
- Welcome message: "Hello, [Student Name]! 👋"
- Attendance summary card: **This Month: 85% (17/20 days)**
- Quick stats: Total days present, absent, attendance percentage
- Last 5 days attendance (green/red dots)
- Link to full attendance history

#### 4. My Profile (`_student/profile.tsx`)
- Read-only view of: Name, Roll Number, Class, Gender, DOB, Father's Name, Mother's Name, Address, Photo
- "Download Profile PDF" button (reuses existing `pdf-student.ts` — zero new code)
- If any detail is wrong, a note says: "Contact your class teacher to update your information."

#### 5. Attendance History (`_student/attendance.tsx`)
- Reuses the existing `AttendanceHistory` calendar component (already built!)
- Shows the monthly calendar with green/red day highlights
- Monthly percentage calculation
- Navigate to previous months

#### 6. Notice Board (`_student/notices.tsx`)
- Reuses the existing `useNotices()` hook (already built!)
- Displays all notices in read-only mode — no post/edit/delete buttons
- Pinned notices appear at the top

### Phase 2 — Future Enhancements (Not Built Now)
These can be added later as new files in `_student/` without touching Phase 1:
- **Exam Marks / Results** — requires new Firestore collection + teacher entry UI
- **Homework Board** — class-specific assignments posted by teachers
- **Fee Status** — payment tracking (if the school ever digitises fees)
- **Teacher Contact** — show class teacher's name (no phone number for privacy)

---

## 🧩 Components to Build

| Component | New or Reused? | Notes |
|---|---|---|
| Student Login Form | **New** | Class dropdown + Roll + DOB fields |
| Student Layout (`_student.tsx`) | **New** | Simpler than staff — no sidebar, just a clean header + bottom nav |
| Student Dashboard Cards | **New** | Attendance summary, welcome message |
| Attendance Calendar | **Reused** | Existing `AttendanceHistory` component — pass studentId |
| Notice Cards | **Reused** | Existing notice list from `notices.tsx` — remove action buttons |
| Profile View | **New** | Read-only version of student profile |
| Profile PDF Download | **Reused** | Existing `pdf-student.ts` — zero changes |
| Student Auth Context | **New** | Separate from staff auth — sessionStorage-based |

---

## 🗄️ Firestore Impact

### Collections Touched:
- `students` — **READ ONLY** (lookup by class + roll + dob for login, fetch by ID for profile)
- `attendance` — **READ ONLY** (filtered by studentId)
- `notices` — **READ ONLY** (all notices, same as staff view)

### New Collections:
- **None!** — The student portal is entirely read-only and uses existing data.

### Security Note:
- No new Firestore writes from the student side.
- The `getCollectionName()` function is used automatically (demo mode stays separate).
- Future Firestore Security Rules should restrict student-side reads to their own `studentId`.

---

## 🛡️ Safety Checklist (Zero Breakage Guarantee)

| Risk | Mitigation |
|---|---|
| Breaking staff routes | Student routes are in `_student/` — completely separate from `_app/` |
| Breaking staff auth | Student auth is a new context — zero changes to `auth-context.tsx` |
| Breaking Firestore data | Student portal is **read-only** — no writes, no deletes |
| Breaking demo mode | `getCollectionName()` is used everywhere — demo data stays isolated |
| Breaking existing components | Reused components are imported, not modified |
| Performance impact | Student portal loads independently — no extra bundle for staff users |

---

## 🔨 Build Order (Step-by-Step)

### Step 1 — Student Auth Context
Create `src/contexts/student-auth-context.tsx` with login/logout logic and sessionStorage persistence. **Completely independent from staff auth.**

### Step 2 — Student Login Page
Create `src/routes/student-login.tsx` with Class/Roll/DOB form and Firestore lookup.

### Step 3 — Student Layout Shell
Create `src/routes/_student.tsx` — simple header with student name, bottom navigation (Dashboard, Attendance, Notices, Profile), and logout button.

### Step 4 — Student Dashboard
Create `src/routes/_student/index.tsx` — welcome card + attendance summary.

### Step 5 — Attendance History Page
Create `src/routes/_student/attendance.tsx` — reuse `AttendanceHistory` component.

### Step 6 — Profile Page
Create `src/routes/_student/profile.tsx` — read-only profile card + PDF download.

### Step 7 — Notice Board
Create `src/routes/_student/notices.tsx` — read-only notice list.

### Step 8 — Landing Page
Update the app's entry point to show both login options (Staff vs Student).

### Step 9 — Testing & Polish
Test all pages, verify no staff features are broken, polish the mobile layout.

---

## 📐 Mobile-First Design Notes
- The student portal should be designed **mobile-first** since most parents will access it on cheap Android phones.
- Use a **bottom navigation bar** (Dashboard | Attendance | Notices | Profile) instead of a sidebar — it is more natural on phones.
- Keep the UI extremely simple — large buttons, big text, minimal inputs.
- All pages should load fast on 3G/4G connections.

---

## 📊 What Success Looks Like
- A parent in a village can open the portal on their phone, enter their child's roll number and DOB, and instantly see: "Your child was present 18 out of 22 days this month (82%)."
- No app download. No Gmail account. No registration. Just works.
