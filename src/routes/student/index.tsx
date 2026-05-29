import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { format } from "date-fns";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { useStudentAttendanceForMonth } from "@/hooks/use-student-data";
import { useSchoolCalendar, getWorkingDaysInRange } from "@/hooks/use-school-calendar";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, User, Bell, BookCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatIndianDate } from "@/lib/date-format";

export const Route = createFileRoute("/student/")({
  component: StudentDashboard,
});

const QUICK_LINKS = [
  {
    to: "/student/attendance" as const,
    label: "Attendance History",
    icon: CalendarDays,
    accent: "#3b82f6",
    color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
  },
  {
    to: "/student/results" as const,
    label: "My Results",
    icon: BookCheck,
    accent: "#a855f7",
    color: "bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300",
  },
  {
    to: "/student/notices" as const,
    label: "Events",
    icon: Bell,
    accent: "#f59e0b",
    color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
  },
  {
    to: "/student/profile" as const,
    label: "My Profile",
    icon: User,
    accent: "#22c55e",
    color: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300",
  },
] as const;

// Circular SVG ring constants
const RING_R = 45;
const RING_C = 2 * Math.PI * RING_R;

function ringStroke(pct: number | null) {
  if (pct === null) return "#94a3b8";
  if (pct >= 85) return "#22c55e";
  if (pct >= 75) return "#eab308";
  return "#ef4444";
}

function StudentDashboard() {
  const { session } = useStudentAuth();
  const student = session!.student;

  const today = format(new Date(), "yyyy-MM-dd");
  const thisMonth = today.slice(0, 7);
  const { data: records = [] } = useStudentAttendanceForMonth(student.id, thisMonth);
  const { data: calendarEntries = [] } = useSchoolCalendar(thisMonth);

  const { presentCount, totalDaysSoFar, absentCount, pct } = useMemo(() => {
    const [year, mon] = thisMonth.split("-").map(Number);
    const presentDates = new Set(
      (records as Array<{ date: string }>).map((r) => r.date),
    );
    const monthStart = `${year}-${String(mon).padStart(2, "0")}-01`;
    const workingDays = getWorkingDaysInRange(monthStart, today, calendarEntries);
    const totalDaysSoFar = workingDays.length;
    const presentCount = workingDays.filter((d) => presentDates.has(d)).length;
    const absentCount = totalDaysSoFar - presentCount;
    const pct = totalDaysSoFar > 0 ? Math.round((presentCount / totalDaysSoFar) * 100) : null;
    return { presentCount, totalDaysSoFar, absentCount, pct };
  }, [records, thisMonth, today, calendarEntries]);

  const stroke = ringStroke(pct);
  const dashOffset = pct !== null ? RING_C * (1 - pct / 100) : RING_C;

  return (
    <div className="space-y-5">
      {/* Welcome banner */}
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
          GHS Kotabagi Student Portal
        </p>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Hello, {student.name?.split(" ")[0]}! 👋
        </h1>
        <p className="text-xs mt-0.5 text-muted-foreground">
          {format(new Date(), "EEEE, d MMMM yyyy")}
        </p>
      </div>

      {/* Circular progress ring card */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-5 space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground text-center">
            Attendance — {format(new Date(thisMonth + "-01"), "MMMM yyyy")}
          </p>

          {/* SVG ring */}
          <div className="flex justify-center">
            <svg width="130" height="130" viewBox="0 0 120 120">
              {/* Background track */}
              <circle
                cx="60"
                cy="60"
                r={RING_R}
                fill="none"
                stroke="#94a3b8"
                strokeOpacity="0.18"
                strokeWidth="10"
              />
              {/* Progress arc */}
              <circle
                cx="60"
                cy="60"
                r={RING_R}
                fill="none"
                stroke={stroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 60 60)"
                style={{ transition: "stroke-dashoffset 0.8s ease" }}
              />
              {/* Percentage text */}
              <text
                x="60"
                y="55"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="22"
                fontWeight="800"
                fill={stroke}
              >
                {pct !== null ? `${pct}%` : "–"}
              </text>
              <text
                x="60"
                y="73"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="9"
                fontWeight="500"
                fill="#64748b"
              >
                This Month
              </text>
            </svg>
          </div>

          {/* Stat pills */}
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center rounded-xl py-2.5 bg-green-50 dark:bg-green-950/30">
              <div className="text-lg font-bold text-green-600 dark:text-green-400">
                {presentCount}
              </div>
              <div className="text-[9px] text-muted-foreground uppercase tracking-wide font-medium">
                Present
              </div>
            </div>
            <div className="text-center rounded-xl py-2.5 bg-red-50 dark:bg-red-950/30">
              <div className="text-lg font-bold text-red-500 dark:text-red-400">
                {absentCount}
              </div>
              <div className="text-[9px] text-muted-foreground uppercase tracking-wide font-medium">
                Absent
              </div>
            </div>
            <div className="text-center rounded-xl py-2.5 bg-blue-50 dark:bg-blue-950/30">
              <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {totalDaysSoFar}
              </div>
              <div className="text-[9px] text-muted-foreground uppercase tracking-wide font-medium">
                Working
              </div>
            </div>
          </div>

          {/* Low attendance warning */}
          {pct !== null && pct < 75 && (
            <p className="rounded-xl bg-red-100/60 dark:bg-red-900/20 px-3 py-2 text-[11px] font-medium text-red-700 dark:text-red-400">
              ⚠️ Your attendance is below 75%. Please attend classes regularly to avoid detention.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Quick link tiles */}
      <div className="grid grid-cols-3 gap-3">
        {QUICK_LINKS.map(({ to, label, icon: Icon, accent, color }) => (
          <Link
            key={to}
            to={to}
            style={{ borderTop: `3px solid ${accent}` }}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card px-2 py-4 text-center shadow-sm transition-all hover:shadow-md active:scale-95"
          >
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", color)}>
              <Icon className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-semibold leading-tight text-foreground">
              {label}
            </span>
          </Link>
        ))}
      </div>

      {/* Student details summary */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-4 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            My Details
          </p>
          {[
            ["Class", `Class ${student.standard}`],
            ["Roll Number", student.rollNumber ?? "–"],
            ["Date of Birth", formatIndianDate(student.dob)],
            ["Gender", student.gender === "male" ? "Male" : "Female"],
            ...(student.fatherName ? [["Father's Name", student.fatherName]] : []),
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-semibold text-right max-w-[60%] truncate">{value}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
