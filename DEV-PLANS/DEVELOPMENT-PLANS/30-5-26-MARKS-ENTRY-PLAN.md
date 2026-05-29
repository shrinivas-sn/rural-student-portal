# F6: Simple Marks & Test Score Entry — Implementation Plan
**Date:** 30 May 2026
**Feature Code:** F6
**Effort:** High | **Impact:** Very High

---

## 1. What We Are Building

An exam management and grade book module consisting of two key interfaces:
1. **Teacher Grade Book (Staff Portal)**:
   - A spreadsheet-like entry screen (optimized for mobile screens) where teachers can select a Class, Subject, Exam Name, Max Marks, and enter scores.
   - An "Absent" toggle for students who missed the exam.
   - A live stats panel showing the **Class Average, Highest Mark, Lowest Mark, and Pass Rate** in real time as values are typed.
2. **Student Progress Card (Student Portal)**:
   - A student results dashboard showcasing scores, subject progress rings/bars, performance classes (Distinction, First Class, Pass, Fail), and a comparison against the class average.
   - A **PDF Progress Report Card** download button that compiles the academic grades and attendance records into a single page.

---

## 2. Firestore Schema & Data Model

To optimize network performance and keep Firestore read/write counts low (saving API quotas), we group all student scores for a single test inside **one document** in the `marks` collection.

### Collection: `marks` (isolated as `demo_marks` or `recruiter_marks` in sandboxes via `getCollectionName`)
```typescript
export interface TestRecord {
  id: string;                      // Firestore Document ID (Auto-generated UUID)
  classId: "8" | "9" | "10";       // Target class standard
  subject: string;                 // "Mathematics" | "Science" | "Social Science" | "English" | "Kannada" | "Hindi"
  testName: string;                // "Unit Test 1" | "Unit Test 2" | "Midterm Exam" | "Annual Exam"
  totalMarks: number;              // Maximum possible marks (e.g. 25, 50, 100)
  date: string;                    // Exam Date (yyyy-MM-dd)
  scores: Record<string, number>;  // Map of studentId -> marks obtained (only present if student was present)
  absents: string[];               // Array of studentIds who were absent for the test
  createdBy: string;               // Author email
  createdAt: any;                  // Firestore serverTimestamp
}
```

---

## 3. File-by-File Change Plan

### A. Shared Types (`src/lib/types.ts`)
* **Task**: Append `TestRecord` interfaces to domain types.

### B. Firestore Query Hooks (`src/hooks/use-marks.ts` — *New*)
* **Task**: Create standard React Query hooks for fetching and mutating tests.
* **Security & Sandboxing**: Respect `isDemoMode` and `isRecruiter` contexts using the `getCollectionName` utility.
* **Hooks**:
  1. `useTestRecords(classId?: string)`: Subscribes to real-time updates or fetches all test records, optionally filtered by class.
  2. `useSaveTestRecord()`: Mutation to create/update an exam record using Firestore `setDoc` or `addDoc`.
  3. `useDeleteTestRecord()`: Mutation to delete an exam document (Admins only).

### C. Student Marks Hook (`src/hooks/use-student-data.ts`)
* **Task**: Add a query helper to fetch results for a logged-in student.
* **Logic**: Queries the `marks` collection where `classId == student.standard`. Computes subject aggregates (such as total scores, percentage, pass/fail status) for this individual student ID.

### D. Staff Sidebar & Layout (`src/routes/_app.tsx`)
* **Task**: Add the **"Test Marks"** link to the navigation menu.
* **Permissions**: Visible to both `admin` and `teacher` roles. If the user is a teacher with a class assignment, they can only access and edit marks for their assigned classes.

### E. Staff Route: Exams Listing (`src/routes/_app/marks.tsx` — *New*)
* **Task**: Layout wrapper for staff exam dashboard.
* **Features**:
  - Displays a summary table of all scheduled and graded tests.
  - Shows metadata: Test Name, Subject, Class, Max Marks, Date, and **Class Average**.
  - Includes a "+ New Test Record" button which redirects teachers to the grade entry view.
  - Allows deleting records (Admin only).

### F. Staff Route: Bulk Entry Grid (`src/routes/_app/marks.$classId.tsx` — *New*)
* **Task**: Spreadsheet-like entry interface (mirroring the `bulk-edit` card grid layout for mobile friendliness).
* **Grid Controls**:
  - Input forms at the top: **Subject** (dropdown selection), **Test Name** (dropdown selection), **Max Marks** (e.g. 25, 50, 100), and **Date**.
  - Student card list where each row has:
    - Student info (Roll Number, Name, Gender badge).
    - **Score Input**: Disabled if the student is absent. Highlights in amber when modified.
    - **Absent Checkbox Toggle**: Checking this disables the score input and adds the student to the `absents` list.
  - **Live stats bar** updating instantly:
    - Class Average = Sum(Scores) / (Total Students Present)
    - Highest / Lowest Mark
    - Pass Rate (% of students scoring >= 35% of Max Marks)
  - Browser unload confirmations (`beforeunload`) to prevent loss of unsaved grades.

### G. Student Portal Route: Performance Dashboard (`src/routes/student/results.tsx` — *New*)
* **Task**: A student results view in the Student/Parent Portal.
* **Design & Aesthetics**:
  - Clean card for each subject showing the latest score (e.g. Maths: `21/25`).
  - **Performance badges**:
    - `Distinction` (Green: >= 85%)
    - `First Class` (Emerald: 60% - 84%)
    - `Pass` (Amber: 35% - 59%)
    - `Fail` (Red: < 35%)
    - `Absent` (Red Outline)
  - Visual linear progress bar showing the scored percentage.
  - **Class Comparison**: A subtle bar overlay indicating the student's score compared to the class average for that test.
  - **"Download Report Card"** button.

### H. Report Card Utility (`src/lib/pdf-report-card.ts` — *New*)
* **Task**: Generate a professional progress report card using `jspdf` and `jspdf-autotable`.
* **PDF Contents**:
  - School Letterhead: "GOVERNMENT HIGH SCHOOL KOTABAGI - STUDENT PROGRESS CARD".
  - Student Details: Student Name, Class, Roll Number, Date of Birth.
  - Performance Grid Table: Subject, Exam Name, Obtained Marks, Max Marks, Percentage, Grade, and Result (Pass/Fail).
  - Consolidated Attendance Summary (pulling monthly metrics dynamically from `useStudentAttendanceForMonth`).
  - Signature blocks for the **Class Teacher** and the **School Headmaster**.

---

## 4. Definition of Done & Safety Guardrails

- [ ] **Data Validation**: Numeric inputs must be constrained between `0` and `Max Marks`. Inputs cannot accept alphabets or negative values.
- [ ] **Database Sandboxing**: Read and write operations must be partitioned into `recruiter_marks`, `demo_marks`, or `marks` based on the context via `getCollectionName`.
- [ ] **Role-Based Access Control**:
  - **Admin**: Full access (Read, Create, Edit, Delete).
  - **Teacher**: Can only create or edit marks for classes they are assigned to (`assignedClasses`).
  - **Student**: Read-only access to their own marks.
- [ ] **PWA / Offline Compliance**: Firestore persistence handles changes locally when offline; updates sync automatically when back online.
