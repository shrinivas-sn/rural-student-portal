// Shared domain types ported from the vanilla app's data shapes.

export type StudentStandard = "8" | "9" | "10" | "graduated";
export type StudentGender = "male" | "female";

export interface CustomField {
  name: string;
  value: string;
}

export interface StudentDocument {
  id: string;
  name: string;
  url: string;
  type: string;
}

export interface Student {
  id: string;
  name: string;
  rollNumber?: string;
  dob?: string;
  standard: StudentStandard;
  gender: StudentGender;
  address?: string;
  fatherName?: string;
  motherName?: string;
  parentPhone?: string;
  profilePicUrl?: string;
  customFields?: CustomField[];
  documents?: StudentDocument[];
  faceDescriptor?: number[];
}

export interface AttendanceRecord {
  id?: string;
  studentId: string;
  name: string;
  class: string;
  date: string;
  status: "Present" | "Absent";
  method?: string;
  // serverTimestamp returned by firestore
  timestamp?: { toDate: () => Date } | Date | null;
}

export type CalendarDayType = "holiday" | "exam_day" | "event" | "half_day";

export interface CalendarEntry {
  date: string;           // yyyy-MM-dd — also the Firestore document ID
  type: CalendarDayType;
  label: string;          // "Diwali", "Annual Sports Day", etc.
  createdBy?: string;     // admin email
  createdAt?: any;        // Firestore serverTimestamp
  isSystem?: boolean;     // Indicates if this entry was imported from an external API
}

// ── Test Marks (F6) ──────────────────────────────────────────────────────────

export type ClassStandardId = "8" | "9" | "10";

export const TEST_SUBJECTS = [
  "Mathematics",
  "Science",
  "Social Science",
  "English",
  "Kannada",
  "Hindi",
] as const;
export type TestSubject = (typeof TEST_SUBJECTS)[number];

export const TEST_NAMES = [
  "Unit Test 1",
  "Unit Test 2",
  "Midterm Exam",
  "Annual Exam",
] as const;
export type TestName = (typeof TEST_NAMES)[number];

/** One Firestore document per test — all students' scores grouped together. */
export interface TestRecord {
  id: string;                       // Firestore document ID
  classId: ClassStandardId;
  subject: TestSubject;
  testName: TestName;
  totalMarks: number;               // Max possible marks (25, 50, 100, ...)
  date: string;                     // yyyy-MM-dd
  scores: Record<string, number>;   // studentId -> marks obtained
  absents: string[];                // studentIds who were absent
  createdBy: string;                // author email/name
  createdAt?: any;                  // Firestore serverTimestamp
}

/** Performance band derived from percentage (35% pass threshold). */
export type GradeBand =
  | "Distinction"   // >= 85
  | "First Class"   // 60 – 84
  | "Pass"          // 35 – 59
  | "Fail"          // < 35
  | "Absent";       // student missed the exam

