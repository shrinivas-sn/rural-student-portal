// School Calendar management page — Admin only.
// Allows admin to mark/unmark dates as holidays or special days.
// All dates stored as "yyyy-MM-dd" in Firestore; displayed as "dd/MM/yyyy" in UI.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  getDaysInMonth,
  startOfMonth,
  format,
  parseISO,
} from "date-fns";
import { useAuth } from "@/contexts/auth-context";
import {
  useSchoolCalendar,
  useSetCalendarDay,
  useDeleteCalendarDay,
} from "@/hooks/use-school-calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/common/page-header";
import { ChevronLeft, ChevronRight, CalendarX2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatIndianDate } from "@/lib/date-format";
import type { CalendarDayType } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/calendar")({
  component: CalendarPage,
});

const TYPE_CONFIG: Record<
  CalendarDayType,
  { label: string; color: string; dot: string }
> = {
  holiday: {
    label: "Holiday",
    color: "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800/40 dark:text-red-300",
    dot: "bg-red-500",
  },
  exam_day: {
    label: "Exam Day",
    color: "bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-950/40 dark:border-orange-800/40 dark:text-orange-300",
    dot: "bg-orange-400",
  },
  event: {
    label: "School Event",
    color: "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800/40 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  half_day: {
    label: "Half Day",
    color: "bg-yellow-50 border-yellow-200 text-yellow-700 dark:bg-yellow-950/40 dark:border-yellow-800/40 dark:text-yellow-300",
    dot: "bg-yellow-400",
  },
};

function CalendarPage() {
  const { role } = useAuth();

  if (role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
        <CalendarX2 className="h-10 w-10 text-muted-foreground opacity-50" />
        <p className="text-sm font-medium text-muted-foreground">
          School Calendar is accessible to Admins only.
        </p>
      </div>
    );
  }

  return <CalendarManager />;
}

function CalendarManager() {
  const today = new Date();
  const [month, setMonth] = useState(format(today, "yyyy-MM"));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formType, setFormType] = useState<CalendarDayType>("holiday");
  const [formLabel, setFormLabel] = useState("");

  const { data: entries = [], isLoading } = useSchoolCalendar(month);
  const setDay = useSetCalendarDay();
  const deleteDay = useDeleteCalendarDay();

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = getDaysInMonth(new Date(y, m - 1));
  const firstDayOfWeek = startOfMonth(new Date(y, m - 1)).getDay();
  const todayStr = format(today, "yyyy-MM-dd");
  const monthLabel = format(new Date(y, m - 1, 1), "MMMM yyyy");

  // Map of date → CalendarEntry for O(1) lookup
  const entryMap = Object.fromEntries(entries.map((e) => [e.date, e]));

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = `${y}-${String(m).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
    return { day: i + 1, dateStr: d };
  });

  const prevMonth = () => {
    const d = new Date(y, m - 2, 1);
    setMonth(format(d, "yyyy-MM"));
  };
  const nextMonth = () => {
    const d = new Date(y, m, 1);
    setMonth(format(d, "yyyy-MM"));
  };

  const openMarkDialog = (dateStr: string) => {
    setSelectedDate(dateStr);
    const existing = entryMap[dateStr];
    if (existing) {
      setFormType(existing.type);
      setFormLabel(existing.label);
    } else {
      setFormType("holiday");
      setFormLabel("");
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!selectedDate) return;
    if (!formLabel.trim()) {
      toast.error("Please enter a label for this day.");
      return;
    }
    try {
      await setDay.mutateAsync({ date: selectedDate, type: formType, label: formLabel.trim() });
      toast.success(`${formatIndianDate(selectedDate)} marked as ${TYPE_CONFIG[formType].label}.`);
      setDialogOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleDelete = async (dateStr: string) => {
    try {
      await deleteDay.mutateAsync(dateStr);
      toast.success(`${formatIndianDate(dateStr)} reset to normal school day.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Upcoming holidays list — next 5 from today
  const upcomingHolidays = entries
    .filter((e) => e.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader
        title="School Calendar"
        subtitle="Mark holidays, exam days, and events. Attendance % calculations automatically exclude holidays."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* ── Calendar Grid ── */}
        <div className="lg:col-span-2">
          <Card className="border-border/60 shadow-card">
            <CardHeader className="pb-3">
              {/* Month navigator */}
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <CardTitle className="text-base font-semibold">{monthLabel}</CardTitle>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 35 }).map((_, i) => (
                    <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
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
                    const entry = entryMap[dateStr];
                    const isToday = dateStr === todayStr;
                    const isWeekendDay = parseISO(dateStr).getDay() === 0 || parseISO(dateStr).getDay() === 6;
                    const cfg = entry ? TYPE_CONFIG[entry.type] : null;
                    return (
                      <button
                        key={day}
                        onClick={() => !isWeekendDay && openMarkDialog(dateStr)}
                        disabled={isWeekendDay}
                        title={
                          isWeekendDay
                            ? "Weekend — cannot mark"
                            : entry
                              ? `${cfg!.label}: ${entry.label} — click to edit`
                              : `${formatIndianDate(dateStr)} — click to mark`
                        }
                        className={cn(
                          "relative flex flex-col items-center justify-center rounded-lg py-1.5 text-[11px] font-medium transition-colors",
                          isWeekendDay && "opacity-30 cursor-not-allowed",
                          !isWeekendDay && !entry && "hover:bg-accent cursor-pointer",
                          entry && cfg && cn("border", cfg.color, "cursor-pointer"),
                          isToday && "ring-2 ring-primary ring-offset-1",
                        )}
                      >
                        <span>{day}</span>
                        {entry && (
                          <span
                            className={cn(
                              "mt-0.5 h-1.5 w-1.5 rounded-full",
                              cfg?.dot ?? "bg-muted-foreground",
                            )}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground border-t border-border/60 pt-3">
                {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
                  <span key={type} className="flex items-center gap-1">
                    <span className={cn("h-2 w-2 rounded-full", cfg.dot)} />
                    {cfg.label}
                  </span>
                ))}
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground opacity-30" />
                  Weekend
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Right: Upcoming + instructions ── */}
        <div className="space-y-4">
          <Card className="border-border/60 shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Upcoming Special Days
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {upcomingHolidays.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No upcoming holidays this month.
                </p>
              ) : (
                upcomingHolidays.map((e) => {
                  const cfg = TYPE_CONFIG[e.type];
                  return (
                    <div
                      key={e.date}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
                        cfg.color,
                      )}
                    >
                      <div>
                        <p className="font-semibold">{e.label}</p>
                        <p className="opacity-75">{formatIndianDate(e.date)} · {cfg.label}</p>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 shrink-0 rounded-lg text-current opacity-60 hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove this entry?</AlertDialogTitle>
                            <AlertDialogDescription>
                              {formatIndianDate(e.date)} ({e.label}) will be reset to a normal school day.
                              Attendance % calculations will update automatically.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(e.date)}
                              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Remove
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-card">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                How it works
              </p>
              <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                <li>• Click any weekday on the calendar to mark it.</li>
                <li>• <span className="text-red-600 font-semibold">Holidays</span> are excluded from attendance % calculations.</li>
                <li>• Students see upcoming holidays on their portal.</li>
                <li>• Changes take effect instantly across the entire app.</li>
                <li>• Weekends are automatically excluded — no need to mark them.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Mark/Edit Day Dialog ── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {entryMap[selectedDate ?? ""] ? "Edit Day" : "Mark Day"}
            </DialogTitle>
            <DialogDescription>
              {selectedDate ? formatIndianDate(selectedDate) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <Select
                value={formType}
                onValueChange={(v) => setFormType(v as CalendarDayType)}
              >
                <SelectTrigger className="rounded-xl" id="calendar-day-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
                    <SelectItem key={type} value={type}>
                      {cfg.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Label</label>
              <Input
                value={formLabel}
                onChange={(e) => setFormLabel(e.target.value)}
                className="rounded-xl"
                placeholder='e.g. "Diwali" or "Unit Test 1"'
                id="calendar-day-label"
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
              />
            </div>
            <div className="flex gap-2">
              {entryMap[selectedDate ?? ""] && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="rounded-xl gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5">
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove this entry?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {selectedDate ? formatIndianDate(selectedDate) : ""} will be reset to a normal school day.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          if (selectedDate) await handleDelete(selectedDate);
                          setDialogOpen(false);
                        }}
                        className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <Button
                className="rounded-xl flex-1"
                onClick={handleSave}
                disabled={setDay.isPending}
              >
                {setDay.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
