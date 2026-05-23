// Student notice board — read-only view of school notices.
// Uses useStudentNotices (always reads real collection).
// No post/pin/delete controls — students can only read.
import { createFileRoute } from "@tanstack/react-router";
import { useStudentNotices } from "@/hooks/use-student-data";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Pin } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/student/notices")({
  component: StudentNoticesPage,
});

function StudentNoticesPage() {
  const { data: notices = [], isLoading } = useStudentNotices();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">School Notices</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Announcements and updates from your school.
        </p>
      </div>

      {isLoading ? (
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
    </div>
  );
}
