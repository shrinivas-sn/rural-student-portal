// App tour content — structured as bullet points for quick, scannable reading.
import type { LucideIcon } from "lucide-react";
import { School, Camera, Users, Megaphone, GraduationCap } from "lucide-react";

export interface TourPoint {
  label: string; // short bold keyword
  text: string;  // brief explanation
}

export interface TourSlide {
  title: string;
  tagline: string; // one-line subtitle shown under the title
  Icon: LucideIcon;
  iconClassName: string;
  points: TourPoint[];
}

export const APP_TOUR: TourSlide[] = [
  {
    title: "Welcome to GHS Kotabagi",
    tagline: "Your complete school management app",
    Icon: School,
    iconClassName: "text-primary",
    points: [
      { label: "Students", text: "Add, edit and manage all student profiles digitally" },
      { label: "Attendance", text: "AI camera marks attendance automatically — no pen, no paper" },
      { label: "Notices", text: "Post announcements visible to staff and parents instantly" },
      { label: "Reports", text: "Download monthly attendance registers as PDFs in one click" },
    ],
  },
  {
    title: "AI Face Attendance",
    tagline: "Hands-free, camera-based attendance marking",
    Icon: Camera,
    iconClassName: "text-emerald-500",
    points: [
      { label: "Open", text: "Click Mark Attendance in the sidebar" },
      { label: "Scan", text: "Click Start Scanning — camera turns on automatically" },
      { label: "Detect", text: "AI recognises each student's face and marks them Present" },
      { label: "Permission", text: "Allow camera access when the browser asks" },
    ],
  },
  {
    title: "Student Management",
    tagline: "Everything about your students in one place",
    Icon: Users,
    iconClassName: "text-blue-500",
    points: [
      { label: "View", text: "Click any Class in the sidebar to see the full student list" },
      { label: "Edit", text: "Tap a student to edit their profile, photo, or custom fields" },
      { label: "Bulk Edit", text: "Edit an entire class at once using the spreadsheet-style Bulk Edit mode" },
      { label: "Promote", text: "Admin only — move all students to the next class at year-end" },
    ],
  },
  {
    title: "Notice Board",
    tagline: "Keep everyone informed instantly",
    Icon: Megaphone,
    iconClassName: "text-amber-500",
    points: [
      { label: "Post", text: "Write a title and message — notice appears for all staff immediately" },
      { label: "Pin", text: "Pin important notices to always keep them at the top" },
      { label: "Visible to all", text: "Parents and students can also read notices on the Student Portal" },
    ],
  },
  {
    title: "Student & Parent Portal",
    tagline: "Parents stay informed — no app download needed",
    Icon: GraduationCap,
    iconClassName: "text-violet-500",
    points: [
      { label: "Login", text: "Students log in with Roll Number + Date of Birth — no Gmail needed" },
      { label: "Attendance", text: "Parents can check their child's monthly attendance calendar" },
      { label: "Profile & Notices", text: "View student profile, download PDF, and read school notices" },
      { label: "Access", text: "Share the link or use the Student Portal button at the bottom of the sidebar" },
    ],
  },
];
