import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { format, getDaysInMonth } from "date-fns";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { useStudentAttendanceForMonth } from "@/hooks/use-student-data";
import { useSchoolCalendar, getWorkingDaysInRange, useUpcomingHolidays } from "@/hooks/use-school-calendar";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarDays, User, Bell, TrendingUp } from "lucide-react";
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
    color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300",
  },
  {
    to: "/student/notices" as const,
    label: "School Notices",
    icon: Bell,
    color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300",
  },
  {
    to: "/student/profile" as const,
    label: "My Profile",
    icon: User,
    color: "bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-300",
  },
] as const;

function StudentDashboard() {
  const { session } = useStudentAuth();
  const student = session!.student;

  const today = format(new Date(), "yyyy-MM-dd");
  const thisMonth = today.slice(0, 7);
  const { data: records = [] } = useStudentAttendanceForMonth(student.id, thisMonth);
  const { data: calendarEntries = [] } = useSchoolCalendar(thisMonth);
  const upcomingHolidays = useUpcomingHolidays(3);

  const { presentCount, totalDaysSoFar, pct } = useMemo(() => {
    const [year, mon] = thisMonth.split("-").map(Number);
    const presentDates = new Set(
      (records as Array<{ date: string }>).map((r) => r.date),
    );
    // Holiday-aware working days denominator
    const monthStart = `${year}-${String(mon).padStart(2, "0")}-01`;
    const workingDays = getWorkingDaysInRange(monthStart, today, calendarEntries);
    const totalDaysSoFar = workingDays.length;
    const presentCount = workingDays.filter((d) => presentDates.has(d)).length;
    const pct = totalDaysSoFar > 0 ? Math.round((presentCount / totalDaysSoFar) * 100) : null;
    return { presentCount, totalDaysSoFar, pct };
  }, [records, thisMonth, today, calendarEntries]);

  const absentCount = totalDaysSoFar - presentCount;

  return (
    <div className="space-y-5">
      {/* Welcome message */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Hello, {student.name?.split(" ")[0]}! 👋
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {format(new Date(), "EEEE, d MMMM yyyy")}
        </p>
      </div>

      {/* This month attendance summary card */}
      <Card
        className={cn(
          "overflow-hidden border shadow-card",
          pct === null
            ? "border-border/60"
            : pct >= 75
              ? "border-green-200/60 dark:border-green-800/40"
              : "border-red-200/60 dark:border-red-800/40",
        )}
      >
        <CardContent
          className={cn(
            "px-5 py-4",
            pct === null
              ? "bg-muted/10"
              : pct >= 75
                ? "bg-green-50/40 dark:bg-green-950/10"
                : "bg-red-50/40 dark:bg-red-950/10",
          )}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Attendance This Month
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight">
                {pct !== null ? `${pct}%` : "–"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {presentCount} present · {absentCount} absent · {totalDaysSoFar} school days
              </p>
            </div>
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl",
                pct === null
                  ? "bg-muted"
                  : pct >= 75
                    ? "bg-green-100 dark:bg-green-900/30"
                    : "bg-red-100 dark:bg-red-900/30",
              )}
            >
              <TrendingUp
                className={cn(
                  "h-7 w-7",
                  pct === null
                    ? "text-muted-foreground"
                    : pct >= 75
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400",
                )}
              />
            </div>
          </div>

          {/* Progress bar */}
          {pct !== null && (
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  pct >= 75 ? "bg-green-500" : "bg-red-500",
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {/* Low attendance warning */}
          {pct !== null && pct < 75 && (
            <p className="mt-3 rounded-xl bg-red-100/60 px-3 py-2 text-[11px] font-medium text-red-700 dark:bg-red-900/20 dark:text-red-400">
              ⚠️ Your attendance is below 75%. Please attend classes regularly to avoid detention.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Quick link cards */}
      <div className="grid grid-cols-3 gap-3">
        {QUICK_LINKS.map(({ to, label, icon: Icon, color }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-card p-4 text-center shadow-sm transition-all hover:shadow-md active:scale-95"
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

      {/* Upcoming Holidays */}
      {upcomingHolidays.length > 0 && (
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-4 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Upcoming Holidays
            </p>
            {upcomingHolidays.map((e) => (
              <div key={e.date} className="flex items-center justify-between text-sm">
                <span className="font-medium">{e.label}</span>
                <span className="text-xs text-muted-foreground">{formatIndianDate(e.date)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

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
