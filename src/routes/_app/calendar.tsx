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
  calendarMonthKey,
} from "@/hooks/use-school-calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumericInput } from "@/components/ui/numeric-input";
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
import { ChevronLeft, ChevronRight, CalendarX2, Trash2, RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatIndianDate } from "@/lib/date-format";
import type { CalendarDayType } from "@/lib/types";
import { toast } from "sonner";
import { getDb } from "@/lib/firebase";
import { writeBatch, doc, serverTimestamp } from "firebase/firestore";
import { useQueryClient } from "@tanstack/react-query";
import { fetchIndianHolidaysServer, type CalendarificHoliday } from "@/services/calendarific";
import { Checkbox } from "@/components/ui/checkbox";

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

  // Sync state and handlers
  const [syncDialogOpen, setSyncDialogOpen] = useState(false);
  const [syncYear, setSyncYear] = useState(String(today.getFullYear()));
  const [syncLoading, setSyncLoading] = useState(false);
  const [apiHolidays, setApiHolidays] = useState<CalendarificHoliday[]>([]);
  const [selectedHolidays, setSelectedHolidays] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");

  const queryClient = useQueryClient();

  const handleFetchHolidays = async () => {
    const yearNum = Number(syncYear);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2049) {
      toast.error("Please enter a valid year between 2020 and 2049.");
      return;
    }
    setSyncLoading(true);
    try {
      const holidays = await fetchIndianHolidaysServer({ data: yearNum });
      
      // Group holidays by local date to prevent duplicates and merge labels
      const mergedMap: Record<string, CalendarificHoliday> = {};
      holidays.forEach((h: CalendarificHoliday) => {
        const { year, month, day } = h.date.datetime;
        const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        
        if (mergedMap[dateStr]) {
          if (!mergedMap[dateStr].name.includes(h.name)) {
            mergedMap[dateStr].name += ` / ${h.name}`;
          }
        } else {
          mergedMap[dateStr] = {
            ...h,
            name: h.name,
          };
        }
      });

      const uniqueHolidays = Object.values(mergedMap).sort((a, b) => {
        const dateA = `${a.date.datetime.year}-${String(a.date.datetime.month).padStart(2, "0")}-${String(a.date.datetime.day).padStart(2, "0")}`;
        const dateB = `${b.date.datetime.year}-${String(b.date.datetime.month).padStart(2, "0")}-${String(b.date.datetime.day).padStart(2, "0")}`;
        return dateA.localeCompare(dateB);
      });

      setApiHolidays(uniqueHolidays);
      
      // By default, select all unique holidays
      const initialSelected: Record<string, boolean> = {};
      uniqueHolidays.forEach((h) => {
        const { year, month, day } = h.date.datetime;
        const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        initialSelected[dateStr] = true;
      });
      setSelectedHolidays(initialSelected);
      toast.success(`Found and grouped ${uniqueHolidays.length} unique holidays for ${syncYear}.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleImportHolidays = async () => {
    const toImport = apiHolidays.filter((h) => {
      const { year, month, day } = h.date.datetime;
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return selectedHolidays[dateStr];
    });

    if (toImport.length === 0) {
      toast.error("No holidays selected for import.");
      return;
    }

    setSyncLoading(true);
    try {
      const db = getDb();
      const batch = writeBatch(db);

      toImport.forEach((h) => {
        const { year, month, day } = h.date.datetime;
        const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const docRef = doc(db, "school_calendar", dateStr);
        batch.set(docRef, {
          date: dateStr,
          type: "holiday",
          label: h.name,
          createdBy: "calendarific_api",
          createdAt: serverTimestamp(),
          isSystem: true,
        });
      });

      await batch.commit();
      toast.success(`Successfully imported ${toImport.length} holidays!`);

      // Invalidate the query caches for all affected months so they refresh instantly
      const affectedMonths = new Set<string>();
      toImport.forEach((h) => {
        const { year, month, day } = h.date.datetime;
        const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        affectedMonths.add(dateStr.slice(0, 7)); // get yyyy-MM
      });

      affectedMonths.forEach((monthStr) => {
        queryClient.invalidateQueries({ queryKey: calendarMonthKey(monthStr) });
      });

      setSyncDialogOpen(false);
      setApiHolidays([]);
      setSearchQuery("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSyncLoading(false);
    }
  };

  const filteredHolidays = apiHolidays.filter((h) =>
    h.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
      >
        <Button
          variant="outline"
          className="rounded-xl gap-1.5 shadow-sm border-primary/20 hover:bg-primary/5 hover:text-primary transition-colors"
          onClick={() => setSyncDialogOpen(true)}
        >
          <RefreshCw className="h-4 w-4" />
          Sync Holidays from API
        </Button>
      </PageHeader>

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
                    const isSunday = parseISO(dateStr).getDay() === 0;
                    const isSaturday = parseISO(dateStr).getDay() === 6;
                    const isWeekendDay = isSunday || isSaturday;
                    const cfg = entry ? TYPE_CONFIG[entry.type] : null;
                    return (
                      <button
                        key={day}
                        onClick={() => openMarkDialog(dateStr)}
                        title={
                          entry
                            ? `${cfg!.label}: ${entry.label} — click to edit`
                            : isSunday
                              ? "Sunday (Weekend) — click to mark"
                              : isSaturday
                                ? "Saturday (Half Day) — click to mark"
                                : `${formatIndianDate(dateStr)} — click to mark`
                        }
                        className={cn(
                          "relative flex flex-col items-center justify-center rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                          isSunday && !entry && "bg-red-50/70 border border-red-200/60 text-red-700 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400 opacity-90 hover:bg-red-100/50 dark:hover:bg-red-950/30",
                          isSaturday && !entry && "bg-yellow-50 border border-yellow-200 text-yellow-800 dark:bg-yellow-950/30 dark:border-yellow-800/30 dark:text-yellow-300 opacity-95 hover:bg-yellow-100/70 dark:hover:bg-yellow-900/30",
                          !isWeekendDay && !entry && "hover:bg-accent",
                          entry && cfg && cn("border", cfg.color),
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
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  Sunday (Weekend)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-yellow-400" />
                  Saturday (Half Day)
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

      {/* ── Sync Holidays Dialog ── */}
      <Dialog open={syncDialogOpen} onOpenChange={(open) => {
        setSyncDialogOpen(open);
        if (!open) {
          setApiHolidays([]);
          setSearchQuery("");
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary animate-none" />
              Sync Holidays from API
            </DialogTitle>
            <DialogDescription>
              Fetch Indian holidays for a selected year and import them directly into the school calendar.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="flex gap-2">
              <div className="flex-1 space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Select Year</label>
                <NumericInput
                  allowDecimals={false}
                  value={syncYear}
                  onChange={(e) => setSyncYear(e.target.value)}
                  placeholder="e.g. 2026"
                  className="rounded-xl"
                  id="sync-year-input"
                />
              </div>
              <div className="flex items-end">
                <Button
                  onClick={handleFetchHolidays}
                  disabled={syncLoading}
                  className="rounded-xl"
                >
                  {syncLoading ? "Fetching..." : "Fetch"}
                </Button>
              </div>
            </div>

            {apiHolidays.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="select-all-holidays"
                      checked={
                        apiHolidays.length > 0 &&
                        apiHolidays.every((h) => {
                          const { year, month, day } = h.date.datetime;
                          const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                          return selectedHolidays[dateStr];
                        })
                      }
                      onCheckedChange={(checked) => {
                        const newSelected: Record<string, boolean> = {};
                        if (checked) {
                          apiHolidays.forEach((h) => {
                            const { year, month, day } = h.date.datetime;
                            const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                            newSelected[dateStr] = true;
                          });
                        }
                        setSelectedHolidays(newSelected);
                      }}
                    />
                    <label
                      htmlFor="select-all-holidays"
                      className="text-xs font-semibold cursor-pointer select-none text-muted-foreground uppercase"
                    >
                      Select All ({apiHolidays.length})
                    </label>
                  </div>
                  
                  <div className="relative w-40">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Filter..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-8 rounded-lg pl-8 text-xs"
                      id="holiday-search-filter"
                    />
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[250px] pr-1 space-y-2">
                  {filteredHolidays.map((h, index) => {
                    const { year, month, day } = h.date.datetime;
                    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    const isChecked = !!selectedHolidays[dateStr];
                    const holidayType = h.type && h.type.length > 0 ? h.type[0] : "Holiday";
                    return (
                      <div
                        key={`${dateStr}-${index}`}
                        className={cn(
                          "flex items-start gap-2.5 rounded-lg border p-2 transition-colors",
                          isChecked
                            ? "bg-accent/40 border-primary/20"
                            : "bg-background border-border/50"
                        )}
                      >
                        <Checkbox
                          id={`holiday-${dateStr}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            setSelectedHolidays((prev) => ({
                              ...prev,
                              [dateStr]: !!checked,
                            }));
                          }}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <label
                            htmlFor={`holiday-${dateStr}`}
                            className="text-xs font-semibold leading-none cursor-pointer select-none block truncate"
                          >
                            {h.name}
                          </label>
                          <span className="text-[10px] text-muted-foreground">
                            {formatIndianDate(dateStr)} · {holidayType}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {filteredHolidays.length === 0 && (
                    <p className="text-center py-6 text-xs text-muted-foreground">
                      No holidays match your filter.
                    </p>
                  )}
                </div>

                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    className="rounded-xl flex-1"
                    onClick={() => {
                      setApiHolidays([]);
                      setSyncDialogOpen(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="rounded-xl flex-1"
                    onClick={handleImportHolidays}
                    disabled={syncLoading}
                  >
                    {syncLoading ? "Syncing..." : "Sync Selected"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
