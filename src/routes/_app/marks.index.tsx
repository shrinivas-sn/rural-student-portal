import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import {
  useTestRecords,
  useDeleteTestRecord,
  computeTestStats,
} from "@/hooks/use-marks";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
import { ArrowRight, BookCheck, Plus, Trash2 } from "lucide-react";
import { formatIndianDate } from "@/lib/date-format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/marks/")({
  component: MarksLandingPage,
});

const ALL_CLASSES = ["8", "9", "10"] as const;

function MarksLandingPage() {
  const { role, assignedClasses, isDemoMode } = useAuth();
  const { data: records = [], isLoading } = useTestRecords();
  const deleteTest = useDeleteTestRecord();

  // Which classes can this user enter marks for?
  const allowedClasses = useMemo(() => {
    if (role === "teacher" && assignedClasses.length > 0) return assignedClasses;
    return [...ALL_CLASSES];
  }, [role, assignedClasses]);

  const [classFilter, setClassFilter] = useState<string>("_all");

  const visibleRecords = useMemo(
    () =>
      classFilter === "_all"
        ? records
        : records.filter((r) => r.classId === classFilter),
    [records, classFilter],
  );

  const handleDelete = async (id: string, label: string) => {
    try {
      await deleteTest.mutateAsync(id);
      toast.success(`Deleted "${label}"`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Test Marks"
        subtitle={
          role === "teacher" && assignedClasses.length > 0
            ? `Enter and review test scores for Class ${assignedClasses.join(", ")}.`
            : "Record test scores by class and download progress reports."
        }
      />

      {/* ── Class picker for new entry ── */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                New Test Record
              </p>
              <p className="text-sm font-medium mt-0.5">
                Pick a class to start entering marks
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Plus className="h-5 w-5" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ALL_CLASSES.map((c) => {
              const disabled = !allowedClasses.includes(c as any);
              return (
                <Link
                  key={c}
                  to="/marks/$classId"
                  params={{ classId: c }}
                  disabled={disabled}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border py-3 text-sm font-semibold transition-all",
                    disabled
                      ? "pointer-events-none opacity-40 border-border/40"
                      : "border-border/60 hover:border-primary/40 hover:bg-primary/5 active:scale-95",
                  )}
                >
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Enter
                  </span>
                  <span className="mt-0.5 text-base">Class {c}</span>
                </Link>
              );
            })}
          </div>
          {isDemoMode && (
            <p className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
              You are in demo mode — marks you enter will be saved to the demo
              sandbox only.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── Filter chips ── */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Filter:
        </span>
        {(["_all", ...ALL_CLASSES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setClassFilter(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-semibold transition-all",
              classFilter === c
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground",
            )}
          >
            {c === "_all" ? "All Classes" : `Class ${c}`}
          </button>
        ))}
      </div>

      {/* ── Records list ── */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse border-border/60">
              <CardContent className="p-4">
                <div className="h-4 w-1/3 rounded bg-muted mb-2" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : visibleRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
            <BookCheck className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-semibold">No test records yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Pick a class above and start entering scores.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleRecords.map((r) => {
            const stats = computeTestStats(r.scores, r.absents, r.totalMarks);
            const avgPct =
              stats.average !== null
                ? Math.round((stats.average / r.totalMarks) * 100)
                : null;
            return (
              <Card
                key={r.id}
                className="border-border/60 shadow-card transition-all hover:border-primary/30"
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                          Class {r.classId}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          {r.testName}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatIndianDate(r.date)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold truncate">
                        {r.subject}
                        <span className="ml-2 text-xs font-medium text-muted-foreground">
                          (out of {r.totalMarks})
                        </span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span>
                          <strong className="text-foreground">
                            {stats.average !== null
                              ? stats.average.toFixed(1)
                              : "–"}
                          </strong>{" "}
                          avg
                          {avgPct !== null && (
                            <span className="ml-1 text-muted-foreground">
                              ({avgPct}%)
                            </span>
                          )}
                        </span>
                        <span>
                          <strong className="text-foreground">
                            {stats.highest ?? "–"}
                          </strong>{" "}
                          high
                        </span>
                        <span>
                          <strong className="text-foreground">
                            {stats.lowest ?? "–"}
                          </strong>{" "}
                          low
                        </span>
                        <span>
                          <strong className="text-foreground">
                            {stats.passRate !== null
                              ? `${Math.round(stats.passRate)}%`
                              : "–"}
                          </strong>{" "}
                          pass
                        </span>
                        {stats.absentCount > 0 && (
                          <span className="text-amber-600 dark:text-amber-400">
                            {stats.absentCount} absent
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {allowedClasses.includes(r.classId) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                          className="h-8 rounded-lg gap-1 text-xs"
                        >
                          <Link
                            to="/marks/$classId"
                            params={{ classId: r.classId }}
                            search={{ edit: r.id }}
                          >
                            Edit
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                      {role === "admin" && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                              title="Delete test record"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete test record?</AlertDialogTitle>
                              <AlertDialogDescription>
                                You are about to permanently delete{" "}
                                <strong>
                                  {r.subject} — {r.testName} (Class {r.classId})
                                </strong>
                                . This cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  handleDelete(
                                    r.id,
                                    `${r.subject} — ${r.testName}`,
                                  )
                                }
                                className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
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