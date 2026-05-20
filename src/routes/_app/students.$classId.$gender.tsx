import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  useStudents,
  useBulkAddStudents,
} from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { exportStudentsCsv, parseStudentsCsv } from "@/lib/csv";
import { Plus, Upload, Download, Search } from "lucide-react";
import { toast } from "sonner";


export const Route = createFileRoute("/_app/students/$classId/$gender")({
  component: StudentsList,
});

function StudentsList() {
  const { classId, gender } = Route.useParams();
  const { isDemoMode } = useAuth();
  const { data: students = [] } = useStudents();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const bulkAdd = useBulkAddStudents();

  const list = useMemo(
    () =>
      students
        .filter((s) => s.standard === classId && s.gender === gender)
        .filter((s) => s.name?.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) =>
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            to="/class/$classId"
            params={{ classId }}
            className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground hover:underline"
          >
            ← Back to Class {classId}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight capitalize">
            {gender === "male" ? "Boys" : "Girls"} — Class {classId}
          </h1>
          <p className="text-sm text-muted-foreground">{list.length} students</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportStudentsCsv(list, `class-${classId}-${gender}.csv`)}
          >
            <Download className="mr-1 h-4 w-4" /> Export
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={isDemoMode}
            onClick={() => fileRef.current?.click()}
          >
            <Upload className="mr-1 h-4 w-4" /> Import
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImport}
          />
          <Button size="sm" onClick={handleAdd}>
            <Plus className="mr-1 h-4 w-4" /> Add Student
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search students..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <Link key={s.id} to="/student/$studentId" params={{ studentId: s.id }}>
            <Card className="transition active:scale-[0.98] hover:border-primary hover:shadow">
              <CardContent className="flex items-center gap-3 p-3">
                <Avatar>
                  <AvatarImage src={s.profilePicUrl} />
                  <AvatarFallback>{s.name?.[0] ?? "?"}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Roll {s.rollNumber || "—"} · Class {s.standard}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
        {list.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed bg-muted/30 p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Plus className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium">No students yet</p>
            <p className="mb-4 text-xs text-muted-foreground">
              Add your first student to get started.
            </p>
            <Button size="sm" onClick={handleAdd}>
              <Plus className="mr-1 h-4 w-4" /> Add Student
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
