import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { format } from "date-fns";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { useStudentMarks } from "@/hooks/use-student-data";
import { useStudentAttendanceForMonth } from "@/hooks/use-student-data";
import {
  useSchoolCalendar,
  getWorkingDaysInRange,
} from "@/hooks/use-school-calendar";
import { generateStudentReportCardPdf } from "@/lib/pdf-report-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Download, Trophy, BookCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatIndianDate } from "@/lib/date-format";
import type { TestRecord } from "@/lib/types";

export const Route = createFileRoute("/student/results")({
  component: StudentResultsPage,
});

type Band = "Distinction" | "First Class" | "Pass" | "Fail" | "Absent";

function bandOf(pct: number | null): Band {
  if (pct === null) return "Absent";
  if (pct >= 85) return "Distinction";
  if (pct >= 60) return "First Class";
  if (pct >= 35) return "Pass";
  return "Fail";
}

const BAND_STYLES: Record<Band, string> = {
  Distinction:
    "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300",
  "First Class":
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  Pass: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  Fail: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  Absent:
    "border border-red-300 text-red-600 dark:border-red-500/50 dark:text-red-400",
};

interface SubjectRow {
  subject: string;
  latest: TestRecord;
  score: number | null; // null = absent
  pct: number | null;
  classAvg: number;
}

function StudentResultsPage() {
  const { session } = useStudentAuth();
  const student = session!.student;

  const { data: allTests = [], isLoading } = useStudentMarks(
    student.id,
    student.standard,
  );

  // Tests where this student has a record (present or absent)
  const relevant = useMemo(
    () =>
      allTests.filter(
        (t) =>
          Object.prototype.hasOwnProperty.call(t.scores, student.id) ||
          t.absents.includes(student.id),
      ),
    [allTests, student.id],
  );

  // Latest test per subject (already sorted newest-first by date in the hook)
  const subjectRows: SubjectRow[] = useMemo(() => {
    const seen = new Map<string, SubjectRow>();
    for (const t of relevant) {
      if (seen.has(t.subject)) continue;
      const isAbsent = t.absents.includes(student.id);
      const score = isAbsent ? null : t.scores[student.id];
      const pct =
        score === null ? null : Math.round((score / t.totalMarks) * 100);
      const present = Object.values(t.scores).filter(
        (v) => typeof v === "number",
      );
      const classAvg = present.length
        ? present.reduce((a, b) => a + b, 0) / present.length
        : 0;
      seen.set(t.subject, {
        subject: t.subject,
        latest: t,
        score,
        pct,
        classAvg,
      });
    }
    return Array.from(seen.values());
  }, [relevant, student.id]);

  // Overall summary across latest-per-subject
  const overall = useMemo(() => {
    const present = subjectRows.filter((r) => r.score !== null);
    if (present.length === 0) return null;
    const totalScore = present.reduce((a, b) => a + (b.score ?? 0), 0);
    const totalMax = present.reduce((a, b) => a + b.latest.totalMarks, 0);
    const pct = Math.round((totalScore / totalMax) * 100);
    return { totalScore, totalMax, pct, band: bandOf(pct) };
  }, [subjectRows]);

  // Attendance summary for the current month (used in PDF)
  const thisMonth = format(new Date(), "yyyy-MM");
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: attRecords = [] } = useStudentAttendanceForMonth(
    student.id,
    thisMonth,
  );
  const { data: calendarEntries = [] } = useSchoolCalendar(thisMonth);
  const attendanceSummary = useMemo(() => {
    const [y, m] = thisMonth.split("-").map(Number);
    const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
    const working = getWorkingDaysInRange(monthStart, today, calendarEntries);
    const presentDates = new Set(
      (attRecords as Array<{ date: string }>).map((r) => r.date),
    );
    const present = working.filter((d) => presentDates.has(d)).length;
    return { present, working: working.length };
  }, [attRecords, calendarEntries, thisMonth, today]);

  const handleDownload = () => {
    generateStudentReportCardPdf({
      student,
      tests: allTests,
      attendance: attendanceSummary,
      monthLabel: format(new Date(thisMonth + "-01"), "MMMM yyyy"),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
            Academic Performance
          </p>
          <h1 className="text-xl font-bold tracking-tight">My Results</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Latest scores from your tests and exams.
          </p>
        </div>
        {subjectRows.length > 0 && (
          <Button
            size="sm"
            onClick={handleDownload}
            className="rounded-xl gap-1.5 shrink-0"
          >
            <Download className="h-4 w-4" />
            Report Card
          </Button>
        )}
      </div>

      {/* ── Overall summary card ── */}
      {overall && (
        <Card className="border-border/60 shadow-card bg-gradient-to-br from-primary/10 to-transparent">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Overall (latest per subject)
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">
                {overall.pct}%
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {overall.totalScore} / {overall.totalMax}
              </p>
            </div>
            <div className="text-right">
              <Trophy className="ml-auto h-7 w-7 text-amber-500" />
              <span
                className={cn(
                  "mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                  BAND_STYLES[overall.band],
                )}
              >
                {overall.band}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Subject cards ── */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse border-border/60">
              <CardContent className="p-4 h-24" />
            </Card>
          ))}
        </div>
      ) : subjectRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
            <BookCheck className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-semibold">No test results yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Your teachers haven't published any test marks for your class yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {subjectRows.map((row) => {
            const band = bandOf(row.pct);
            const classAvgPct = Math.round(
              (row.classAvg / row.latest.totalMarks) * 100,
            );
            return (
              <Card key={row.subject} className="border-border/60 shadow-card">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {row.subject}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {row.latest.testName} ·{" "}
                        {formatIndianDate(row.latest.date)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap",
                        BAND_STYLES[band],
                      )}
                    >
                      {band}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <div className="text-xl font-bold tabular-nums">
                      {row.score === null ? "—" : row.score}
                      <span className="text-xs font-medium text-muted-foreground ml-1">
                        / {row.latest.totalMarks}
                      </span>
                    </div>
                    <div className="text-sm font-bold tabular-nums">
                      {row.pct === null ? "Absent" : `${row.pct}%`}
                    </div>
                  </div>

                  {row.pct !== null && (
                    <>
                      <Progress value={row.pct} className="h-2" />
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>
                          Class avg:{" "}
                          <strong className="text-foreground tabular-nums">
                            {row.classAvg.toFixed(1)} ({classAvgPct}%)
                          </strong>
                        </span>
                        <span
                          className={
                            row.pct >= classAvgPct
                              ? "text-green-600 dark:text-green-400 font-semibold"
                              : "text-amber-600 dark:text-amber-400 font-semibold"
                          }
                        >
                          {row.pct >= classAvgPct
                            ? `+${row.pct - classAvgPct} vs class`
                            : `${row.pct - classAvgPct} vs class`}
                        </span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}