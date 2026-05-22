import { useState, useEffect, useMemo, useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useStudents, useBulkUpdateStudents } from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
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
import { ChevronLeft, Save, X, Search, TableProperties } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

export const Route = createFileRoute("/_app/bulk-edit/$classId")({
  component: BulkEditPage,
});

// Columns visible in bulk edit — standard and gender are structural; use Promote/profile for those.
const EDITABLE_FIELDS: Array<{
  key: keyof Student;
  label: string;
  type?: string;
  placeholder?: string;
}> = [
  { key: "rollNumber", label: "Roll No.", placeholder: "01" },
  { key: "name", label: "Full Name", placeholder: "Student name" },
  { key: "fatherName", label: "Father's Name", placeholder: "Father's name" },
  { key: "motherName", label: "Mother's Name", placeholder: "Mother's name" },
  { key: "dob", label: "Date of Birth", type: "date" },
  { key: "address", label: "Address", placeholder: "Village / Town" },
];

function BulkEditPage() {
  const { classId } = Route.useParams();
  const { isDemoMode } = useAuth();
  const { data: students = [], isLoading } = useStudents();
  const bulkUpdate = useBulkUpdateStudents();

  // edits[studentId] = { field: newValue, ... } — only stores what changed
  const [edits, setEdits] = useState<Record<string, Partial<Student>>>({});
  const [q, setQ] = useState("");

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

  const filtered = useMemo(
    () =>
      classStudents.filter((s) =>
        s.name?.toLowerCase().includes(q.toLowerCase()),
      ),
    [classStudents, q],
  );

  const dirtyCount = Object.keys(edits).length;
  const isDirty = dirtyCount > 0;

  // ── Browser-level navigation guard ──────────────────────────────────────────
  // Warns the user before closing the tab / refreshing if there are unsaved changes.
  useEffect(() => {
    if (!isDirty || typeof window === "undefined") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  // ── Field change handler ─────────────────────────────────────────────────────
  const setField = useCallback(
    (id: string, field: keyof Student, value: string) => {
      const original = students.find((s) => s.id === id);
      if (!original) return;
      setEdits((prev) => {
        const prevEdits = prev[id] ?? {};
        const originalValue = String((original as any)[field] ?? "");
        // If value is back to original, remove it from the dirty map
        if (value === originalValue) {
          const { [field]: _removed, ...rest } = prevEdits as any;
          if (Object.keys(rest).length === 0) {
            const { [id]: _student, ...remaining } = prev;
            return remaining;
          }
          return { ...prev, [id]: rest };
        }
        return { ...prev, [id]: { ...prevEdits, [field]: value } };
      });
    },
    [students],
  );

  // ── Save all changes ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    const updates = Object.entries(edits).map(([id, data]) => ({ id, data }));
    try {
      await bulkUpdate.mutateAsync(updates);
      toast.success(
        `${updates.length} student${updates.length > 1 ? "s" : ""} updated successfully.`,
      );
      setEdits({});
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleDiscard = () => {
    setEdits({});
    toast.info("All changes discarded.");
  };

  // ── Demo mode guard ──────────────────────────────────────────────────────────
  if (isDemoMode) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center mt-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <TableProperties className="h-7 w-7 text-muted-foreground" />
        </div>
        <h3 className="text-base font-semibold">Not available in Demo Mode</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in as staff to use Bulk Edit.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── Back button ── */}
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 text-muted-foreground hover:text-foreground"
      >
        <Link to="/class/$classId" params={{ classId }}>
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to Class {classId}
        </Link>
      </Button>

      {/* ── Header ── */}
      <PageHeader
        title={`Bulk Edit — Class ${classId}`}
        subtitle={
          isDirty
            ? `${dirtyCount} student${dirtyCount > 1 ? "s" : ""} have unsaved changes`
            : `${classStudents.length} students — click any field to edit inline`
        }
      >
        <div className="flex gap-2">
          {/* Discard button — only shown when there are changes */}
          {isDirty && (
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl gap-1.5"
              onClick={handleDiscard}
              disabled={bulkUpdate.isPending}
            >
              <X className="h-4 w-4" />
              Discard
            </Button>
          )}

          {/* Save button — wrapped in AlertDialog for confirmation */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                className="rounded-xl gap-1.5"
                disabled={!isDirty || bulkUpdate.isPending}
              >
                <Save className="h-4 w-4" />
                {bulkUpdate.isPending
                  ? "Saving..."
                  : isDirty
                    ? `Save (${dirtyCount})`
                    : "Save"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Save all changes?</AlertDialogTitle>
                <AlertDialogDescription>
                  You are about to update {dirtyCount} student record
                  {dirtyCount > 1 ? "s" : ""} in Class {classId}. This cannot
                  be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleSave}
                  className="rounded-xl"
                >
                  Save All Changes
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </PageHeader>

      {/* ── Search bar ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search student by name..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="rounded-xl pl-9"
        />
      </div>

      {/* ── Student cards ── */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse border-border/60">
              <CardContent className="p-4">
                <div className="mb-3 h-4 w-1/4 rounded bg-muted" />
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="h-9 rounded bg-muted" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            No students found in Class {classId}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((student) => {
            const hasChanges = student.id in edits;
            const studentEdits = edits[student.id] ?? {};

            // Get the current display value: edited value > original value > ""
            const getValue = (field: keyof Student): string => {
              if (field in studentEdits) return String((studentEdits as any)[field] ?? "");
              return String((student as any)[field] ?? "");
            };

            return (
              <Card
                key={student.id}
                className={cn(
                  "border shadow-card transition-all duration-200",
                  hasChanges
                    ? "border-amber-400/60 bg-amber-50/30 dark:border-amber-500/40 dark:bg-amber-950/10"
                    : "border-border/60",
                )}
              >
                <CardContent className="p-4">
                  {/* Card header row — avatar + name + "Edited" badge */}
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                        {student.rollNumber ?? "–"}
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {student.gender === "male" ? "Boy" : "Girl"}
                      </span>
                    </div>
                    {hasChanges && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        ✏️ Edited
                      </span>
                    )}
                  </div>

                  {/* Editable fields grid */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EDITABLE_FIELDS.map(({ key, label, type, placeholder }) => {
                      const currentVal = getValue(key);
                      const originalVal = String((student as any)[key] ?? "");
                      const fieldChanged =
                        key in studentEdits && currentVal !== originalVal;

                      return (
                        <div key={key}>
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {label}
                          </label>
                          <Input
                            type={type ?? "text"}
                            value={currentVal}
                            placeholder={placeholder ?? label}
                            onChange={(e) =>
                              setField(student.id, key, e.target.value)
                            }
                            className={cn(
                              "h-8 rounded-lg text-sm transition-colors",
                              fieldChanged
                                ? "border-amber-400 bg-amber-50 text-amber-900 focus-visible:ring-amber-300 dark:border-amber-500/70 dark:bg-amber-950/30 dark:text-amber-100"
                                : "",
                            )}
                          />
                        </div>
                      );
                    })}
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
