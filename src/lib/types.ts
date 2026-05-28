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

