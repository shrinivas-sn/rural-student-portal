import { useState } from "react";
import { format, getDaysInMonth, startOfMonth } from "date-fns";
import { useAttendanceForMonth } from "@/hooks/use-students";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Check, X, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Shows a student's attendance for any month as a calendar grid.
 * Read-only. Safe to remove from student.$studentId.tsx without breaking anything.
 */
export function AttendanceHistory({ studentId }: { studentId: string }) {
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));

  // We fetch all attendance for the month (no class filter) and filter by studentId
  // client-side. The hook skips the query when classId is empty, so we use a
  // dedicated query key trick: pass "_all" and filter afterward.
  const { data: allRecords = [], isLoading } = useAttendanceForMonth("_all", month);

  const presentDates = new Set(
    (allRecords as Array<{ studentId: string; date: string }>)
      .filter((r) => r.studentId === studentId)
      .map((r) => r.date),
  );

  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = getDaysInMonth(new Date(year, mon - 1));
  const firstDayOfWeek = startOfMonth(new Date(year, mon - 1)).getDay(); // 0=Sun
  const today = format(new Date(), "yyyy-MM-dd");
  const monthLabel = format(new Date(year, mon - 1, 1), "MMMM yyyy");

  const prevMonth = () => {
    const d = new Date(year, mon - 2, 1);
    setMonth(format(d, "yyyy-MM"));
  };
  const nextMonth = () => {
    const d = new Date(year, mon, 1);
    const next = format(d, "yyyy-MM");
    if (next <= format(new Date(), "yyyy-MM")) setMonth(next);
  };

  const presentCount = Array.from({ length: daysInMonth }, (_, i) => {
    const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return dateStr <= today && presentDates.has(dateStr);
  }).filter(Boolean).length;

  const totalDaysSoFar = Array.from({ length: daysInMonth }, (_, i) => {
    const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return dateStr <= today;
  }).filter(Boolean).length;

  const pct = totalDaysSoFar > 0 ? Math.round((presentCount / totalDaysSoFar) * 100) : null;

  return (
    <div className="space-y-3">
      {/* Month navigator */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{monthLabel}</span>
        <div className="flex items-center gap-1">
          {pct !== null && (
            <span
              className={cn(
                "mr-2 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                pct >= 75
                  ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300"
                  : "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
              )}
            >
              {pct}% this month
            </span>
          )}
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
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
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="text-[10px] font-semibold text-muted-foreground py-1">
            {d}
          </div>
        ))}

        {/* Leading empty cells */}
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {/* Day cells */}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isFuture = dateStr > today;
          const isPresent = !isFuture && presentDates.has(dateStr);
          const isAbsent = !isFuture && !presentDates.has(dateStr);
          const isToday = dateStr === today;

          return (
            <div
              key={day}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg py-1 text-[11px] font-medium transition-colors",
                isFuture && "text-muted-foreground/30",
                isPresent && "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
                isAbsent && "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400",
                isToday && "ring-2 ring-primary ring-offset-1",
              )}
            >
              <span>{day}</span>
              {isPresent && <Check className="h-2.5 w-2.5 mt-0.5" />}
              {isAbsent && <X className="h-2.5 w-2.5 mt-0.5" />}
              {isFuture && <Minus className="h-2.5 w-2.5 mt-0.5 opacity-30" />}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      {!isLoading && (
        <div className="flex items-center gap-4 pt-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-green-200 dark:bg-green-900" />
            Present ({presentCount})
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-100 dark:bg-red-900" />
            Absent ({totalDaysSoFar - presentCount})
          </span>
        </div>
      )}
    </div>
  );
}
