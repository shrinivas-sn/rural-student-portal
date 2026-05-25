// Static seed data for the recruiter sandbox.
// Written to `recruiter_*` Firestore collections by the Reset function in staff.tsx.
// All names and data are fictional — no real student information is used.

import type { Student } from "@/lib/types";

export const RECRUITER_STUDENTS: Omit<Student, "id">[] = [
  { name: "Arjun Patil", rollNumber: "1", standard: "8", gender: "male", fatherName: "Ramesh Patil", motherName: "Sunita Patil", parentPhone: "9876543210", address: "12, MG Road, Kotabagi", customFields: [], documents: [] },
  { name: "Priya Kulkarni", rollNumber: "2", standard: "8", gender: "female", fatherName: "Suresh Kulkarni", motherName: "Meena Kulkarni", parentPhone: "9845123456", address: "45, Station Road, Kotabagi", customFields: [], documents: [] },
  { name: "Rahul Desai", rollNumber: "3", standard: "8", gender: "male", fatherName: "Vijay Desai", motherName: "Kavita Desai", parentPhone: "9765432100", address: "7, Laxmi Nagar, Kotabagi", customFields: [], documents: [] },
  { name: "Sneha Joshi", rollNumber: "1", standard: "9", gender: "female", fatherName: "Anil Joshi", motherName: "Rekha Joshi", parentPhone: "9823456789", address: "22, Gandhi Nagar, Kotabagi", customFields: [], documents: [] },
  { name: "Kiran Naik", rollNumber: "2", standard: "9", gender: "male", fatherName: "Mohan Naik", motherName: "Lata Naik", parentPhone: "9812345678", address: "8, Main Street, Kotabagi", customFields: [], documents: [] },
  { name: "Ankita Hegde", rollNumber: "3", standard: "9", gender: "female", fatherName: "Prakash Hegde", motherName: "Sharda Hegde", parentPhone: "9801234567", address: "33, Temple Road, Kotabagi", customFields: [], documents: [] },
  { name: "Suresh Kumar", rollNumber: "1", standard: "10", gender: "male", fatherName: "Raju Kumar", motherName: "Geetha Kumar", parentPhone: "9790123456", address: "5, Park Lane, Kotabagi", customFields: [], documents: [] },
  { name: "Deepa Rao", rollNumber: "2", standard: "10", gender: "female", fatherName: "Nagesh Rao", motherName: "Usha Rao", parentPhone: "9779012345", address: "19, River View, Kotabagi", customFields: [], documents: [] },
  { name: "Manjunath Shetty", rollNumber: "4", standard: "8", gender: "male", fatherName: "Ganesh Shetty", motherName: "Padma Shetty", parentPhone: "9768901234", address: "3, Nehru Road, Kotabagi", customFields: [], documents: [] },
  { name: "Pooja Gowda", rollNumber: "3", standard: "10", gender: "female", fatherName: "Lokesh Gowda", motherName: "Savita Gowda", parentPhone: "9757890123", address: "11, School Lane, Kotabagi", customFields: [], documents: [] },
];

// Generates attendance records for the past 20 weekdays.
// Each student has ~80% attendance (realistic ratio).
function getRecentWeekdays(count: number): string[] {
  const dates: string[] = [];
  let d = new Date();
  while (dates.length < count) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      dates.push(d.toISOString().slice(0, 10));
    }
  }
  return dates;
}

export interface SeedAttendanceRecord {
  studentId: string;
  name: string;
  class: string;
  date: string;
  status: "Present" | "Absent";
  method: string;
}

export function buildSeedAttendance(
  students: Array<{ id: string; name: string; standard: string }>,
): SeedAttendanceRecord[] {
  const dates = getRecentWeekdays(20);
  const records: SeedAttendanceRecord[] = [];
  students.forEach((s, idx) => {
    dates.forEach((date, di) => {
      // ~80% present — skip every 5th day per student (staggered by index)
      const isAbsent = (di + idx) % 5 === 4;
      records.push({
        studentId: s.id,
        name: s.name,
        class: s.standard,
        date,
        status: isAbsent ? "Absent" : "Present",
        method: "face",
      });
    });
  });
  return records;
}

export const RECRUITER_NOTICES = [
  {
    title: "Unit Test 1 — Schedule",
    body: "Unit Test 1 will be held from 10th to 14th June. All students must bring their hall tickets. Absentees will need to apply for re-examination.",
    pinned: true,
    targetClass: "all",
    createdBy: "Principal",
  },
  {
    title: "Sports Day — 20 June",
    body: "Annual Sports Day is scheduled for 20th June. Students selected for events must report to the ground by 8 AM. Parents are welcome.",
    pinned: false,
    targetClass: "all",
    createdBy: "Principal",
  },
  {
    title: "Class 10 — Pre-Board Exam Dates",
    body: "Pre-board examinations for Class 10 will commence from 1st July. Timetable is posted on the school notice board.",
    pinned: false,
    targetClass: "10",
    createdBy: "Class Teacher",
  },
];
