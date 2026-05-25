// Student attendance page — shows a full calendar for any month.
// Uses useStudentAttendanceForMonth (always real collection) instead of the
// staff useAttendanceForMonth hook (which is tied to isDemoMode).
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format, getDaysInMonth, startOfMonth } from "date-fns";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { useStudentAttendanceForMonth } from "@/hooks/use-student-data";
import { useSchoolCalendar, getWorkingDaysInRange } from "@/hooks/use-school-calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student/attendance")({
  component: StudentAttendancePage,
});

function StudentAttendancePage() {
  const { session } = useStudentAuth();
  const student = session!.student;
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const { data: records = [], isLoading } = useStudentAttendanceForMonth(
    student.id,
    month,
  );
  // Fetch school calendar for this month (always real collection — not demo)
  const { data: calendarEntries = [] } = useSchoolCalendar(month);

  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = getDaysInMonth(new Date(year, mon - 1));
  const firstDayOfWeek = startOfMonth(new Date(year, mon - 1)).getDay();
  const today = format(new Date(), "yyyy-MM-dd");
  const monthLabel = format(new Date(year, mon - 1, 1), "MMMM yyyy");

  // Map of date → CalendarEntry for O(1) holiday lookup
  const holidayMap = Object.fromEntries(calendarEntries.map((e) => [e.date, e]));

  const presentDates = new Set(
    (records as Array<{ date: string }>).map((r) => r.date),
  );

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = `${year}-${String(mon).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return { day: i + 1, dateStr: d };
  });

  // Use holiday-aware working days for accurate attendance %
  const monthStart = `${year}-${String(mon).padStart(2, "0")}-01`;
  const workingDays = getWorkingDaysInRange(monthStart, today, calendarEntries);
  const totalDaysSoFar = workingDays.length;
  const presentCount = workingDays.filter((d) => presentDates.has(d)).length;
  const pct = totalDaysSoFar > 0 ? Math.round((presentCount / totalDaysSoFar) * 100) : null;

  // Holiday count: calendar entries that fall within the range so far
  const holidayCount = Object.keys(holidayMap).filter(
    (d) => d >= monthStart && d <= today,
  ).length;

  const prevMonth = () => {
    const d = new Date(year, mon - 2, 1);
    setMonth(format(d, "yyyy-MM"));
  };
  const nextMonth = () => {
    const d = new Date(year, mon, 1);
    const next = format(d, "yyyy-MM");
    if (next <= format(new Date(), "yyyy-MM")) setMonth(next);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Attendance History
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {student.name} · Class {student.standard} · Roll {student.rollNumber}
        </p>
      </div>

      <Card className="border-border/60 shadow-card">
        <CardContent className="p-4 space-y-4">
          {/* Month navigator */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="text-sm font-semibold">{monthLabel}</p>
              {pct !== null && (
                <span
                  className={cn(
                    "text-[11px] font-bold",
                    pct >= 75 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
                  )}
                >
                  {pct}% ({presentCount}/{totalDaysSoFar} days)
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={nextMonth}
              disabled={month >= format(new Date(), "yyyy-MM")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Stat strip */}
          <div className="flex gap-2">
            <div className="flex-1 rounded-xl py-1.5 bg-green-50 dark:bg-green-950/30 text-center">
              <span className="text-sm font-bold text-green-600 dark:text-green-400">{presentCount}</span>
              <span className="text-[10px] text-muted-foreground ml-1">Present</span>
            </div>
            <div className="flex-1 rounded-xl py-1.5 bg-red-50 dark:bg-red-950/30 text-center">
              <span className="text-sm font-bold text-red-500 dark:text-red-400">{totalDaysSoFar - presentCount}</span>
              <span className="text-[10px] text-muted-foreground ml-1">Absent</span>
            </div>
            <div className="flex-1 rounded-xl py-1.5 bg-muted/40 text-center">
              <span className="text-sm font-bold text-foreground">{holidayCount}</span>
              <span className="text-[10px] text-muted-foreground ml-1">Holiday</span>
            </div>
          </div>

          {/* Calendar grid */}
          {isLoading ? (
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="h-9 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 text-center">
              {/* Day headers */}
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <div key={d} className="py-1 text-[10px] font-semibold text-muted-foreground">
                  {d}
                </div>
              ))}
              {/* Leading empty cells */}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`e-${i}`} />
              ))}
              {/* Day cells */}
              {days.map(({ day, dateStr }) => {
                const isFuture = dateStr > today;
                const isHoliday = !!holidayMap[dateStr];
                const isPresent = !isFuture && !isHoliday && presentDates.has(dateStr);
                const isAbsent = !isFuture && !isHoliday && !presentDates.has(dateStr);
                const isToday = dateStr === today;
                const holidayLabel = holidayMap[dateStr]?.label;
                return (
                  <div
                    key={day}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-lg py-1.5 text-[11px] font-medium transition-colors",
                      isFuture && "text-muted-foreground/30",
                      isHoliday && "bg-muted/60 text-muted-foreground",
                      isPresent && "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
                      isAbsent && "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400",
                      isToday && "ring-2 ring-primary ring-offset-1",
                    )}
                    title={isHoliday ? `Holiday: ${holidayLabel}` : undefined}
                  >
                    <span>{day}</span>
                    {isPresent && <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-green-500" />}
                    {isAbsent && <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-red-400" />}
                    {isHoliday && <span className="mt-0.5 text-[7px] font-bold leading-none text-violet-400">H</span>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[10px] text-muted-foreground pt-1">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-red-400" /> Absent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-[7px] font-bold text-violet-400">H</span> Holiday
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Low attendance notice */}
      {pct !== null && pct < 75 && (
        <Card className="border-red-200/60 bg-red-50/30 dark:border-red-800/40 dark:bg-red-950/10 shadow-card">
          <CardContent className="p-4">
            <p className="text-sm font-semibold text-red-700 dark:text-red-400">
              ⚠️ Attendance Warning
            </p>
            <p className="mt-1 text-[12px] text-red-600 dark:text-red-400">
              Your attendance this month is {pct}%, which is below the required 75%.
              Please attend classes regularly.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
