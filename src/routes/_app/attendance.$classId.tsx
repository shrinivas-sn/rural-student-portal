import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { useStudents, useAttendanceForDate } from "@/hooks/use-students";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { generateAttendancePdf } from "@/lib/pdf";
import { Download, FileBarChart, UserCheck, UserX } from "lucide-react";

export const Route = createFileRoute("/_app/attendance/$classId")({
  component: AttendanceReport,
});

function AttendanceReport() {
  const { classId } = Route.useParams();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const { data: students = [] } = useStudents();
  const { data: attendance = [] } = useAttendanceForDate(date);

  const classStudents = useMemo(
    () => students.filter((s) => s.standard === classId),
    [students, classId],
  );

  const presentIds = useMemo(
    () =>
      new Set(
        (attendance as unknown as Array<{ studentId: string; class?: string }>)
          .filter((a) => !a.class || a.class === classId)
          .map((a) => a.studentId),
      ),
    [attendance, classId],
  );

  const presentCount = classStudents.filter((s) => presentIds.has(s.id)).length;
  const absentCount = classStudents.length - presentCount;

  const downloadPdf = () =>
    generateAttendancePdf({
      classId,
      date,
      students,
      attendance: attendance as any,
    });

  return (
    <div className="space-y-5">
      <Link
        to="/reports"
        className="inline-flex min-h-[44px] items-center text-xs text-muted-foreground hover:underline"
      >
        ← All reports
      </Link>

      {/* Hero / download CTA */}
      <div className="overflow-hidden rounded-2xl bg-gradient-primary p-6 text-primary-foreground shadow-elegant">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-2.5 backdrop-blur-sm">
              <FileBarChart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Class {classId} Attendance Report
              </h1>
              <p className="text-sm opacity-90">
                {format(new Date(date + "T00:00:00"), "EEEE, d MMMM yyyy")}
              </p>
            </div>
          </div>
          <Button
            size="lg"
            variant="secondary"
            onClick={downloadPdf}
            className="w-full shadow-soft sm:w-auto"
          >
            <Download className="mr-2 h-5 w-5" /> Download PDF
          </Button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Total" value={classStudents.length} tone="muted" />
        <StatTile
          label="Present"
          value={presentCount}
          tone="success"
          Icon={UserCheck}
        />
        <StatTile
          label="Absent"
          value={absentCount}
          tone="destructive"
          Icon={UserX}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Roster</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-44"
              aria-label="Report date"
            />
            <Button size="sm" variant="outline" onClick={downloadPdf}>
              <Download className="mr-1 h-4 w-4" /> PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="-mx-2 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Roll</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {classStudents
                  .slice()
                  .sort(
                    (a, b) =>
                      (parseInt(a.rollNumber ?? "9999") || 9999) -
                      (parseInt(b.rollNumber ?? "9999") || 9999),
                  )
                  .map((s) => {
                    const present = presentIds.has(s.id);
                    return (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {s.rollNumber || "—"}
                        </TableCell>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>
                          {present ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
                              Present
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="bg-destructive/15 text-destructive hover:bg-destructive/20">
                              Absent
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                {classStudents.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-10 text-center text-sm text-muted-foreground">
                      No students in this class yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
  Icon,
}: {
  label: string;
  value: number;
  tone: "muted" | "success" | "destructive";
  Icon?: any;
}) {
  const toneClass =
    tone === "success"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : tone === "destructive"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  return (
    <Card className="border-border/60 shadow-soft">
      <CardContent className="flex items-center gap-3 p-4">
        {Icon && (
          <div className={`rounded-lg p-2 ${toneClass}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="text-xl font-bold tracking-tight">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
