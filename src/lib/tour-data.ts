// App tour content — structured as bullet points for quick, scannable reading.
import type { LucideIcon } from "lucide-react";
import { School, Camera, Users, Megaphone, GraduationCap, ShieldCheck, FileBarChart } from "lucide-react";

export interface TourPoint {
  label: string; // short bold keyword — location, action, or context
  text: string;  // brief explanation of what happens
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
    title: "Welcome to Student Portal",
    tagline: "Here's what this app does in 30 seconds",
    Icon: School,
    iconClassName: "text-primary",
    points: [
      { label: "What this app does", text: "Manage students, mark attendance, post notices and download reports — all without paper" },
      { label: "How to navigate", text: "Use the sidebar on the left to switch between pages" },
      { label: "This guide", text: "Swipe through the next slides to learn each feature quickly" },
    ],
  },
  {
    title: "Who Can Access What",
    tagline: "Three types of users — each with their own level of access",
    Icon: ShieldCheck,
    iconClassName: "text-primary",
    points: [
      { label: "👑 Principal (Admin)", text: "Full access — manage staff roles, promote students, view all classes, post notices, download reports" },
      { label: "🧑‍🏫 Teacher", text: "Class-level access — mark attendance, edit students, post notices; cannot manage staff or promote students" },
      { label: "🎓 Student / Parent", text: "Read-only portal — view own attendance, profile, and school notices; cannot change any data" },
      { label: "How roles are assigned", text: "The Principal sets teacher roles from Admin → Staff Management in the sidebar" },
    ],
  },
  {
    title: "AI Face Attendance",
    tagline: "Camera marks attendance automatically — no typing needed",
    Icon: Camera,
    iconClassName: "text-emerald-500",
    points: [
      { label: "Sidebar → Mark Attendance", text: "Opens the AI attendance page for your class" },
      { label: "Click 'Start Scanning'", text: "Camera turns on and starts detecting students automatically" },
      { label: "What happens", text: "Each student's face is recognised and marked Present instantly" },
      { label: "Tip", text: "Click 'Allow' when the browser asks for camera permission" },
    ],
  },
  {
    title: "Student Management",
    tagline: "Every student's record in one place",
    Icon: Users,
    iconClassName: "text-blue-500",
    points: [
      { label: "Sidebar → Class 8 / 9 / 10", text: "Opens the full student list for that class" },
      { label: "Click any student", text: "View and edit their profile, photo, and custom fields" },
      { label: "Bulk Edit button", text: "Edit the whole class at once in a fast spreadsheet-style view" },
      { label: "Admin → Promote Students", text: "Moves all students to the next class at year-end (Admin only)" },
    ],
  },
  {
    title: "Notice Board",
    tagline: "Post announcements — staff and parents see them instantly",
    Icon: Megaphone,
    iconClassName: "text-amber-500",
    points: [
      { label: "Sidebar → Notice Board", text: "Opens the school announcement board" },
      { label: "Click 'Add Notice'", text: "Write a title and message — it appears for everyone immediately" },
      { label: "Pin icon on a notice", text: "Pins that notice to the top so it stays visible" },
      { label: "Who sees it", text: "All staff and parents/students on the Student Portal can read notices" },
    ],
  },
  {
    title: "Reports & Downloads",
    tagline: "Generate PDFs for records, registers, and student profiles",
    Icon: FileBarChart,
    iconClassName: "text-rose-500",
    points: [
      { label: "Admin → Reports", text: "View class-wise attendance summary for any month" },
      { label: "Download Attendance Register", text: "Exports a full monthly attendance sheet as a PDF — ready to submit to authorities" },
      { label: "Student profile PDF", text: "Open any student's profile and click Download PDF — includes photo and all details" },
    ],
  },
  {
    title: "Student & Parent Portal",
    tagline: "Parents check attendance from their phone — no app download",
    Icon: GraduationCap,
    iconClassName: "text-violet-500",
    points: [
      { label: "How parents log in", text: "Open the app → click 'Student / Parent Portal' → enter Roll Number and Date of Birth" },
      { label: "What they can see", text: "Monthly attendance calendar, student profile, and school notices" },
      { label: "No Gmail needed", text: "Works with just the roll number and date of birth — no registration required" },
      { label: "Share the link", text: "Send the portal link once on WhatsApp — parents can bookmark it on their phone" },
    ],
  },
];
