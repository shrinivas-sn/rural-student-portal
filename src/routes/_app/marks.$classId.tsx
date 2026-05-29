import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback } from "react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/auth-context";
import { useStudents } from "@/hooks/use-students";
import {
  useTestRecords,
  useSaveTestRecord,
  computeTestStats,
} from "@/hooks/use-marks";
import {
  TEST_SUBJECTS,
  TEST_NAMES,
  type TestSubject,
  type TestName,
  type ClassStandardId,
} from "@/lib/types";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ChevronLeft, Save, X, ClipboardCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/marks/$classId")({
  validateSearch: (search: Record<string, unknown>) => ({
    edit: typeof search.edit === "string" ? search.edit : undefined,
  }),
  component: MarksEntryPage,
});

const TOTAL_MARK_OPTIONS = [10, 20, 25, 50, 100];

function MarksEntryPage() {
  const { classId } = Route.useParams();
  const { edit: editId } = Route.useSearch();
  const navigate = useNavigate();
  const { role, assignedClasses, isDemoMode } = useAuth();
  const { data: students = [], isLoading: studentsLoading } = useStudents();
  const { data: records = [] } = useTestRecords();
  const saveTest = useSaveTestRecord();

  // ── Permission guard ──
  const canEdit =
    role !== "teacher" ||
    assignedClasses.length === 0 ||
    assignedClasses.includes(classId as ClassStandardId);

  // ── Class roster, sorted by roll number ──
  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.standard === classId)
        .sort(
          (a, b) =>
            (parseInt(a.rollNumber ?? "9999") || 9999) -
            (parseInt(b.rollNumber ?? "9999") || 9999),
        ),
    [students, classId],
  );

  // ── Form fields ──
  const [subject, setSubject] = useState<TestSubject>(TEST_SUBJECTS[0]);
  const [testName, setTestName] = useState<TestName>(TEST_NAMES[0]);
  const [totalMarks, setTotalMarks] = useState<number>(25);
  const [date, setDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [scores, setScores] = useState<Record<string, number>>({});
  const [absents, setAbsents] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);

  // ── Hydrate from existing record when ?edit=<id> is present ──
  const editingRecord = useMemo(
    () => (editId ? records.find((r) => r.id === editId) : null),
    [editId, records],
  );
  useEffect(() => {
    if (!editingRecord) return;
    setSubject(editingRecord.subject);
    setTestName(editingRecord.testName);
    setTotalMarks(editingRecord.totalMarks);
    setDate(editingRecord.date);
    setScores({ ...editingRecord.scores });
    setAbsents(new Set(editingRecord.absents));
    setDirty(false);
  }, [editingRecord]);

  // ── beforeunload guard ──
  useEffect(() => {
    if (!dirty || typeof window === "undefined") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // ── Field handlers ──
  const setScore = useCallback(
    (studentId: string, raw: string) => {
      // Numeric only, clamp to [0, totalMarks]
      if (raw === "") {
        setScores((prev) => {
          const { [studentId]: _removed, ...rest } = prev;
          return rest;
        });
      } else {
        const n = Number(raw);
        if (Number.isNaN(n) || n < 0) return;
        const clamped = Math.min(n, totalMarks);
        setScores((prev) => ({ ...prev, [studentId]: clamped }));
      }
      setDirty(true);
    },
    [totalMarks],
  );

  const toggleAbsent = useCallback((studentId: string) => {
    setAbsents((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
    // Clear score if marking absent
    setScores((prev) => {
      if (!prev[studentId]) return prev;
      const { [studentId]: _removed, ...rest } = prev;
      return rest;
    });
    setDirty(true);
  }, []);

  // ── Live stats ──
  const stats = useMemo(
    () => computeTestStats(scores, Array.from(absents), totalMarks),
    [scores, absents, totalMarks],
  );

  // ── Save ──
  const handleSave = async () => {
    if (stats.totalEntered === 0) {
      toast.error("Enter at least one score or mark a student absent.");
      return;
    }
    try {
      await saveTest.mutateAsync({
        id: editingRecord?.id,
        classId: classId as ClassStandardId,
        subject,
        testName,
        totalMarks,
        date,
        scores,
        absents: Array.from(absents),
      });
      toast.success(
        editingRecord ? "Test record updated." : "Test record saved.",
      );
      setDirty(false);
      navigate({ to: "/marks" });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // ── Permission guard UI ──
  if (!canEdit) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center mt-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <ClipboardCheck className="h-7 w-7 text-muted-foreground" />
        </div>
        <h3 className="text-base font-semibold">Class not assigned</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          You can only enter marks for your assigned class
          {assignedClasses.length > 1 ? "es" : ""}: {assignedClasses.join(", ")}
        </p>
        <Button variant="outline" asChild className="mt-4 rounded-xl">
          <Link to="/marks">Back to Marks</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 text-muted-foreground hover:text-foreground"
      >
        <Link to="/marks">
          <ChevronLeft className="mr-1 h-4 w-4" />
          All Tests
        </Link>
      </Button>

      <PageHeader
        title={
          editingRecord
            ? `Edit Test — Class ${classId}`
            : `Enter Marks — Class ${classId}`
        }
        subtitle={
          dirty
            ? "You have unsaved changes."
            : `${classStudents.length} students on the roster.`
        }
      >
        <div className="flex gap-2">
          {dirty && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl gap-1.5"
              onClick={() => {
                if (editingRecord) {
                  setScores({ ...editingRecord.scores });
                  setAbsents(new Set(editingRecord.absents));
                } else {
                  setScores({});
                  setAbsents(new Set());
                }
                setDirty(false);
                toast.info("Changes discarded.");
              }}
              disabled={saveTest.isPending}
            >
              <X className="h-4 w-4" />
              Discard
            </Button>
          )}
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saveTest.isPending}
            className="rounded-xl gap-1.5"
          >
            <Save className="h-4 w-4" />
            {saveTest.isPending
              ? "Saving..."
              : editingRecord
                ? "Update"
                : "Save"}
          </Button>
        </div>
      </PageHeader>

      {isDemoMode && (
        <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 px-4 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/20 dark:text-amber-300">
          Demo mode — marks go to the demo sandbox only.
        </div>
      )}

      {/* ── Test details ── */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Subject
            </label>
            <Select
              value={subject}
              onValueChange={(v) => {
                setSubject(v as TestSubject);
                setDirty(true);
              }}
            >
              <SelectTrigger className="h-9 rounded-lg text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEST_SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Test Name
            </label>
            <Select
              value={testName}
              onValueChange={(v) => {
                setTestName(v as TestName);
                setDirty(true);
              }}
            >
              <SelectTrigger className="h-9 rounded-lg text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEST_NAMES.map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Max Marks
            </label>
            <Select
              value={String(totalMarks)}
              onValueChange={(v) => {
                setTotalMarks(Number(v));
                setDirty(true);
              }}
            >
              <SelectTrigger className="h-9 rounded-lg text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOTAL_MARK_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Date
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setDirty(true);
              }}
              className="h-9 rounded-lg text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Live stats ── */}
      <Card className="border-border/60 shadow-card bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="p-3 grid grid-cols-4 gap-2 text-center">
          <StatPill
            label="Average"
            value={
              stats.average !== null ? stats.average.toFixed(1) : "—"
            }
            sub={`/ ${totalMarks}`}
          />
          <StatPill
            label="Highest"
            value={stats.highest !== null ? String(stats.highest) : "—"}
          />
          <StatPill
            label="Lowest"
            value={stats.lowest !== null ? String(stats.lowest) : "—"}
          />
          <StatPill
            label="Pass Rate"
            value={
              stats.passRate !== null
                ? `${Math.round(stats.passRate)}%`
                : "—"
            }
            sub={`${stats.passCount}/${stats.presentCount}`}
          />
        </CardContent>
      </Card>

      {/* ── Student grid ── */}
      {studentsLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse border-border/60">
              <CardContent className="p-3 h-14" />
            </Card>
          ))}
        </div>
      ) : classStudents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            No students enrolled in Class {classId}.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {classStudents.map((s) => {
            const isAbsent = absents.has(s.id);
            const score = scores[s.id];
            const hasValue = score !== undefined || isAbsent;
            return (
              <Card
                key={s.id}
                className={cn(
                  "border transition-all",
                  isAbsent
                    ? "border-red-300/60 bg-red-50/30 dark:border-red-500/30 dark:bg-red-950/10"
                    : hasValue
                      ? "border-amber-300/60 bg-amber-50/30 dark:border-amber-500/30 dark:bg-amber-950/10"
                      : "border-border/60",
                )}
              >
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[12px] font-bold text-primary">
                    {s.rollNumber ?? "—"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{s.name}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {s.gender === "male" ? "Boy" : "Girl"}
                    </p>
                  </div>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={totalMarks}
                    placeholder="—"
                    value={isAbsent ? "" : (score ?? "")}
                    disabled={isAbsent}
                    onChange={(e) => setScore(s.id, e.target.value)}
                    className={cn(
                      "h-9 w-20 rounded-lg text-center text-sm font-semibold tabular-nums",
                      isAbsent && "opacity-40",
                    )}
                  />
                  <span className="text-[11px] text-muted-foreground w-8 shrink-0">
                    /{totalMarks}
                  </span>
                  <label
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors",
                      isAbsent
                        ? "border-red-400 bg-red-100 text-red-700 dark:border-red-500/60 dark:bg-red-900/30 dark:text-red-300"
                        : "border-border text-muted-foreground hover:border-red-300",
                    )}
                  >
                    <Checkbox
                      checked={isAbsent}
                      onCheckedChange={() => toggleAbsent(s.id)}
                      className="h-3.5 w-3.5"
                    />
                    Absent
                  </label>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatPill({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl bg-background/60 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-base font-bold leading-none tabular-nums">
        {value}
      </p>
      {sub && (
        <p className="mt-0.5 text-[9px] text-muted-foreground tabular-nums">
          {sub}
        </p>
      )}
    </div>
  );
}