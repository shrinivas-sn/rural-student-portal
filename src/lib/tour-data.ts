// App tour content — ported from app-code/js/tour_data.js.
import type { LucideIcon } from "lucide-react";
import { School, Camera, Smile, Mic, Lock } from "lucide-react";

export interface TourSlide {
  title: string;
  Icon: LucideIcon;
  iconClassName: string;
  description: string; // can contain <br>, <strong>
}

export const APP_TOUR: TourSlide[] = [
  {
    title: "Welcome to Smart Portal",
    Icon: School,
    iconClassName: "text-primary",
    description: `Welcome to the future of school management!<br>
    1. This app uses AI to manage Student profiles, Mark Attendance, and Classroom Monitoring efficiently.<br>
    2. Unique features integrated into a single app.`,
  },
  {
    title: "Smart Attendance",
    Icon: Camera,
    iconClassName: "text-emerald-500",
    description: `Step-by-step:<br>
    1. Create a profile with name and a face scan.<br>
    2. For demo users these two are enough to test.<br>
    3. Open <strong>Mark Attendance</strong>.<br>
    4. Click <strong>Start Scanning</strong> to begin.<br>
    5. Allow camera permission when prompted.<br>
    6. The model detects faces and marks attendance.`,
  },
  {
    title: "Class Mood Monitor",
    Icon: Smile,
    iconClassName: "text-yellow-500",
    description: `Check the classroom vibe:<br>
    1. Click <strong>Class Mood</strong> in the sidebar.<br>
    2. Click <strong>Start Monitor</strong>.<br>
    3. The model detects mood from facial expressions.<br>
    4. A fun, interactive feature.`,
  },
  {
    title: "Voice Commander",
    Icon: Mic,
    iconClassName: "text-rose-500",
    description: `Control the app hands-free! Click the mic to toggle listening.<br>
    Magic commands:<br>
    • "Start Attendance" / "Stop Attendance"<br>
    • "Start Mood Monitor" / "Stop Mood Monitor"<br>
    • "Go to Dashboard"<br>
    • "Download 8th Class Report" (specify the class)`,
  },
  {
    title: "Permissions Info",
    Icon: Lock,
    iconClassName: "text-muted-foreground",
    description: `Click <strong>Allow</strong> when the browser asks for Camera or Microphone access.<br>
    If blocked, check your browser site settings.`,
  },
];
