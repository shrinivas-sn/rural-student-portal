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
import { ChevronLeft, ChevronRight, Check, X, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ShareAttendanceModal } from "@/components/student/share-attendance-modal";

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
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Attendance History
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {student.name} · Class {student.standard} · Roll {student.rollNumber}
          </p>
        </div>
        <ShareAttendanceModal
          studentId={student.id}
          studentName={student.name}
          studentClass={student.standard}
          rollNumber={student.rollNumber}
          month={month}
        />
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
                      "flex flex-col items-center justify-center rounded-lg py-1 text-[11px] font-medium transition-colors",
                      isFuture && "text-muted-foreground/30",
                      isHoliday && "bg-muted/60 text-muted-foreground",
                      isPresent && "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
                      isAbsent && "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400",
                      isToday && "ring-2 ring-primary ring-offset-1",
                    )}
                    title={isHoliday ? `Holiday: ${holidayLabel}` : undefined}
                  >
                    <span>{day}</span>
                    {isPresent && <Check className="h-2.5 w-2.5 mt-0.5" />}
                    {isAbsent && <X className="h-2.5 w-2.5 mt-0.5" />}
                    {isFuture && <Minus className="h-2.5 w-2.5 mt-0.5 opacity-30" />}
                    {isHoliday && <span className="text-[8px] leading-none mt-0.5 opacity-60">H</span>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-5 text-[11px] text-muted-foreground pt-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-green-200 dark:bg-green-900" />
              Present ({presentCount})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-100 dark:bg-red-900" />
              Absent ({totalDaysSoFar - presentCount})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-muted" />
              Holiday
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
