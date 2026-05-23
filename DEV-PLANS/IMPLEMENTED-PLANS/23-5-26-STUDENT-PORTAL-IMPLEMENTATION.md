# Student / Parent Portal - Implementation Details

## Overview
A completely isolated, read-only portal for students and parents. It allows them to view their monthly attendance, personal profile, and school notices without requiring a Google account, password, or an app download.

---

## 1. Architecture & Routing Isolation
The most critical aspect of the Student Portal is its strict separation from the staff-side application.
- **Routing Engine:** Both portals share TanStack Router (`__root.tsx`) but split immediately at the layout level.
- **Staff Layout (`_app.tsx`):** Handles everything under `/` and staff routes.
- **Student Layout (`student.tsx`):** A completely separate layout file handling everything under `/student/`.
- **Normalization:** Addressed TanStack Router's index resolution so that both `/student` and `/student/` accurately map to the student dashboard.

## 2. Authentication Flow (`student-auth-context.tsx`)
Unlike the staff portal which relies on Google Firebase Auth, the Student Portal uses a custom, lightweight authentication mechanism:
- **Credentials:** Users log in using a combination of **Class**, **Roll Number**, and **Date of Birth (DOB)**. This ensures privacy without requiring complex password management.
- **Verification:** The system queries Firestore (`students` collection) to find a matching document for the given Class, Roll Number, and exact DOB string (e.g., "YYYY-MM-DD").
- **Session Management:** Upon successful verification, the session is stored in `sessionStorage`. This ensures the session persists across page reloads but is automatically cleared when the browser tab is closed.
- **Context Provider:** The `StudentAuthProvider` wraps the `__root.tsx` `Outlet` but maintains state completely independently from the staff `AuthProvider`.

## 3. Data Fetching & Security (`use-student-data.ts`)
The student portal requires a robust, read-only data fetching strategy that always queries real data, ignoring any "Demo Mode" states that the staff app might be using.
- **Custom Hooks:** Created dedicated hooks (`useStudentProfile`, `useStudentAttendance`) that bypass the standard `getCollectionName()` logic used by staff.
- **Hardcoded Paths:** These hooks explicitly fetch from the base `students` and `attendance` collections to guarantee they always retrieve real production data.
- **Read-Only Enforcement:** There are zero mutation hooks (no add, edit, or delete functionality) exposed or imported in the student routes.

## 4. UI / UX & Feature Pages
The interface is designed with a "Mobile-First" approach, mimicking a native mobile application, as the primary audience (parents) will access it via smartphones.

### Layout (`student.tsx`)
- **Sticky Header:** Displays the portal name and a quick "Sign Out" button (with an `AlertDialog` confirmation).
- **Bottom Navigation Bar:** Contains 4 fixed tabs (Dashboard, Attendance, Notices, Profile) for easy thumb reachability.

### Pages
1. **Login Page (`/student-login.tsx`)**
   - Clean, centered form with class selection, roll number input, and an HTML date picker for DOB.
   - Automatically redirects to `/student` if a valid session already exists in `sessionStorage`.

2. **Dashboard (`/student/index.tsx`)**
   - The landing page post-login.
   - Displays a prominent overall Attendance Percentage calculated dynamically from the current month's data.
   - Features quick-action cards navigating to other sections.

3. **Attendance Calendar (`/student/attendance.tsx`)**
   - Reuses the `AttendanceHistory` component logic to render a full-month grid.
   - Allows users to navigate to previous months to review historical present/absent statuses.
   - Highlights the current day automatically.

4. **Profile View (`/student/profile.tsx`)**
   - A detailed, read-only view of the student's demographic and academic information (Address, Blood Group, Guardian details).
   - Integrates the existing `pdf-student.ts` logic, allowing parents to download a complete PDF of the profile with a single click.

5. **Notice Board (`/student/notices.tsx`)**
   - Reuses the `useNotices` hook.
   - Displays school-wide announcements in a read-only feed. Staff can pin notices, which will also appear at the top for students.

## 5. Entry Points
- Staff and public users are directed to the portal via a clear, permanent "Student / Parent Portal →" link added to the main staff sidebar footer.
- The route can be shared directly via WhatsApp as `[domain]/student-login`.
