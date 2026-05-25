// Student Events page — renamed from "School Notices".
// Has two internal tabs:
//   1. Notices — read-only view of teacher-posted notices
//   2. Calendar Events — upcoming holidays & events from school_calendar
// Uses useStudentNotices (always real collection) and useUpcomingHolidays.
// No post/pin/delete controls — students can only read.
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStudentNotices } from "@/hooks/use-student-data";
import { useUpcomingHolidays } from "@/hooks/use-school-calendar";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Pin, CalendarX2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { formatIndianDate } from "@/lib/date-format";

export const Route = createFileRoute("/student/notices")({
  component: StudentEventsPage,
});

type Tab = "notices" | "events";

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  holiday: { label: "Holiday", color: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300" },
  exam_day: { label: "Exam Day", color: "bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300" },
  event: { label: "School Event", color: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300" },
  half_day: { label: "Half Day", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-300" },
};

function StudentEventsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("notices");
  const { session } = useStudentAuth();
  const studentClass = session?.student?.standard ?? "";
  const { data: allNotices = [], isLoading: noticesLoading } = useStudentNotices();
  // Filter: show notices for this class or all-class notices (also show legacy notices without targetClass)
  const notices = allNotices.filter(
    (n) => !n.targetClass || n.targetClass === "all" || n.targetClass === studentClass,
  );
  // Fetch next 20 upcoming holidays/events — plenty for the list
  const upcomingEvents = useUpcomingHolidays(20);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Events</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          School notices, holidays, and upcoming events.
        </p>
      </div>

      {/* ── Tab switcher ── */}
      <div className="flex gap-1 rounded-xl bg-muted/50 p-1">
        <button
          id="tab-notices"
          onClick={() => setActiveTab("notices")}
          className={cn(
            "flex-1 rounded-lg py-2 text-[12px] font-semibold transition-all",
            activeTab === "notices"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          📢 Notices
        </button>
        <button
          id="tab-calendar-events"
          onClick={() => setActiveTab("events")}
          className={cn(
            "flex-1 rounded-lg py-2 text-[12px] font-semibold transition-all",
            activeTab === "events"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          📅 Calendar Events
        </button>
      </div>

      {/* ── Notices Tab ── */}
      {activeTab === "notices" && (
        <>
          {noticesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse border-border/60">
                  <CardContent className="p-4">
                    <div className="h-4 w-1/2 rounded bg-muted mb-2" />
                    <div className="h-3 w-full rounded bg-muted" />
                    <div className="h-3 w-3/4 rounded bg-muted mt-1" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : notices.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Bell className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold">No notices yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Check back later for school announcements.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notices.map((notice) => {
                const createdDate = notice.createdAt
                  ? (() => {
                      try {
                        return formatDistanceToNow(
                          typeof notice.createdAt === "object" && "toDate" in notice.createdAt
                            ? notice.createdAt.toDate()
                            : new Date(notice.createdAt as any),
                          { addSuffix: true },
                        );
                      } catch {
                        return "";
                      }
                    })()
                  : "";

                return (
                  <Card
                    key={notice.id}
                    className={cn(
                      "border shadow-card transition-all",
                      notice.pinned
                        ? "border-primary/30 bg-primary/5 dark:bg-primary/5"
                        : "border-border/60",
                    )}
                  >
                    <CardContent className="p-4">
                      {/* Pinned badge */}
                      {notice.pinned && (
                        <div className="mb-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-primary">
                          <Pin className="h-3 w-3" />
                          Pinned
                        </div>
                      )}
                      {/* Title */}
                      <h3 className="text-sm font-semibold leading-snug">{notice.title}</h3>
                      {/* Body */}
                      {notice.body && (
                        <p className="mt-1.5 text-[12px] text-muted-foreground whitespace-pre-wrap leading-relaxed">
                          {notice.body}
                        </p>
                      )}
                      {/* Footer */}
                      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Bell className="h-3 w-3" />
                        <span>{notice.createdBy}</span>
                        {createdDate && (
                          <>
                            <span>·</span>
                            <span>{createdDate}</span>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── Calendar Events Tab ── */}
      {activeTab === "events" && (
        <>
          {upcomingEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <CalendarX2 className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="text-base font-semibold">No upcoming events</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                No holidays or events scheduled for the coming days.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((e) => {
                const cfg = TYPE_LABELS[e.type] ?? { label: e.type, color: "bg-muted text-muted-foreground" };
                return (
                  <Card key={e.date} className="border-border/60 shadow-card">
                    <CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{e.label}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatIndianDate(e.date)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                          cfg.color,
                        )}
                      >
                        {cfg.label}
                      </span>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
