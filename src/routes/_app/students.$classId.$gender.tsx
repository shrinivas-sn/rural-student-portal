import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useStudents, useBulkAddStudents } from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { exportStudentsCsv, parseStudentsCsv } from "@/lib/csv";
import {
  Plus,
  Upload,
  Download,
  Search,
  ChevronLeft,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/students/$classId/$gender")({
  component: StudentsList,
});

function StudentsList() {
  const { classId, gender } = Route.useParams();
  const { isDemoMode } = useAuth();
  const { data: students = [], isLoading } = useStudents();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const bulkAdd = useBulkAddStudents();

  const list = useMemo(
    () =>
      students
        .filter((s) => s.standard === classId && s.gender === gender)
        .filter((s) => s.name?.toLowerCase().includes(q.toLowerCase()))
        .sort(
          (a, b) =>
            (parseInt(a.rollNumber ?? "9999") || 9999) -
            (parseInt(b.rollNumber ?? "9999") || 9999),
        ),
    [students, classId, gender, q],
  );

  const handleAdd = () => {
    navigate({
      to: "/student/$studentId",
      params: { studentId: "new" },
      search: { class: classId, gender },
    });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const rows = await parseStudentsCsv(f);
      await bulkAdd.mutateAsync(rows);
      toast.success(`Imported ${rows.length} students.`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Page Header ── */}
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-1 text-muted-foreground hover:text-foreground">
          <Link to="/class/$classId" params={{ classId }}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Class {classId}
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight capitalize md:text-2xl">
              {gender === "male" ? "Boys" : "Girls"} — Class {classId}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {list.length} {gender === "male" ? "boys" : "girls"} enrolled
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportStudentsCsv(list, `class-${classId}-${gender}.csv`)
              }
              className="rounded-xl"
            >
              <Download className="mr-1 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isDemoMode}
              onClick={() => fileRef.current?.click()}
              className="rounded-xl"
            >
              <Upload className="mr-1 h-4 w-4" />
              Import CSV
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImport}
            />
            <Button size="sm" onClick={handleAdd} className="rounded-xl">
              <Plus className="mr-1 h-4 w-4" />
              Add Student
            </Button>
          </div>
        </div>
      </div>

      {/* ── Search bar ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="rounded-xl pl-9"
        />
      </div>

      {/* ── Student Grid ── */}
      {isLoading && students.length === 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="border-border/60 shadow-card">
              <CardContent className="flex items-center gap-3 p-4">
                <Skeleton className="h-11 w-11 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          isDemoMode={isDemoMode}
          onAdd={handleAdd}
          onImport={() => fileRef.current?.click()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <Link
              key={s.id}
              to="/student/$studentId"
              params={{ studentId: s.id }}
              className="group block"
            >
              <Card className="border-border/60 shadow-card transition-all group-hover:border-primary/30 group-hover:shadow-elegant group-active:scale-[0.98]">
                <CardContent className="flex items-center gap-3 p-4">
                  <Avatar className="h-11 w-11 shrink-0 ring-2 ring-border group-hover:ring-primary/30 transition-all">
                    <AvatarImage src={s.profilePicUrl} />
                    <AvatarFallback
                      className={cn(
                        "text-sm font-semibold",
                        gender === "male"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                          : "bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300",
                      )}
                    >
                      {s.name?.[0] ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
                      {s.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="font-medium">Roll {s.rollNumber || "—"}</span>
                      <span>·</span>
                      <span>Class {s.standard}</span>
                    </div>
                  </div>
                  <ChevronLeft className="h-4 w-4 rotate-180 text-muted-foreground/40 group-hover:text-primary/60 transition-all group-hover:translate-x-0.5" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({
  isDemoMode,
  onAdd,
  onImport,
}: {
  isDemoMode: boolean;
  onAdd: () => void;
  onImport: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
        <UserPlus className="h-8 w-8 text-primary" />
      </div>
      <h3 className="text-base font-semibold">No students in this group yet</h3>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        Add your first student or import from a CSV file to get started.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="sm" onClick={onAdd} className="rounded-xl">
          <Plus className="mr-1 h-4 w-4" />
          Add Student
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isDemoMode}
          onClick={onImport}
          className="rounded-xl"
        >
          <Upload className="mr-1 h-4 w-4" />
          Import CSV
        </Button>
      </div>
    </div>
  );
}
