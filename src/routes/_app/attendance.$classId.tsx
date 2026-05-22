import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { useStudents, useAttendanceForDate, useAttendanceForMonth } from "@/hooks/use-students";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { generateAttendancePdf } from "@/lib/pdf";
import { generateMonthlyAttendancePdf } from "@/lib/pdf-monthly";
import { Download, UserCheck, UserX, Users, ChevronLeft, CalendarRange } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { StatTile } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";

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
        (
          attendance as unknown as Array<{
            studentId: string;
            class?: string;
          }>
        )
          .filter((a) => !a.class || a.class === classId)
          .map((a) => a.studentId),
      ),
    [attendance, classId],
  );

  const presentCount = classStudents.filter((s) => presentIds.has(s.id)).length;
  const absentCount = classStudents.length - presentCount;
  const attendanceRate =
    classStudents.length > 0
      ? Math.round((presentCount / classStudents.length) * 100)
      : 0;

  const downloadPdf = () =>
    generateAttendancePdf({
      classId,
      date,
      students,
      attendance: attendance as any,
    });

  // Monthly PDF state
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const { data: monthlyAttendance = [] } = useAttendanceForMonth(classId, month);

  const downloadMonthlyPdf = () =>
    generateMonthlyAttendancePdf({
      classId,
      month,
      students,
      attendance: monthlyAttendance as any,
    });

  return (
    <div className="space-y-5">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 text-muted-foreground hover:text-foreground"
      >
        <Link to="/reports">
          <ChevronLeft className="mr-1 h-4 w-4" />
          All Reports
        </Link>
      </Button>

      <PageHeader
        title={`Class ${classId} — Attendance Report`}
        subtitle={format(new Date(date + "T00:00:00"), "EEEE, d MMMM yyyy")}
      >
        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadPdf} className="rounded-xl gap-2">
            <Download className="h-4 w-4" />
            Daily PDF
          </Button>
          <div className="flex items-center gap-1.5">
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 rounded-xl w-36 text-sm"
              aria-label="Select month for monthly report"
            />
            <Button variant="outline" onClick={downloadMonthlyPdf} className="rounded-xl gap-2">
              <CalendarRange className="h-4 w-4" />
              Monthly PDF
            </Button>
          </div>
        </div>
      </PageHeader>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-3 gap-4">
        <StatTile
          label="Total"
          value={classStudents.length}
          Icon={Users}
          color="blue"
        />
        <StatTile
          label="Present"
          value={presentCount}
          Icon={UserCheck}
          color="green"
          rate={attendanceRate}
        />
        <StatTile
          label="Absent"
          value={absentCount}
          Icon={UserX}
          color="red"
          rate={100 - attendanceRate}
        />
      </div>

      {/* ── Attendance Table Card ── */}
      <Card className="border-border/60 shadow-card">
        <CardHeader className="flex flex-col gap-3 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Roster</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {classStudents.length} students in Class {classId}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl sm:w-44"
              aria-label="Report date"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={downloadPdf}
              className="rounded-xl shrink-0"
            >
              <Download className="mr-1 h-4 w-4" />
              PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <div className="-mx-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border/60 bg-muted/30 hover:bg-muted/30">
                  <TableHead className="pl-6 w-16 text-[11px] font-semibold uppercase tracking-wider">
                    Roll
                  </TableHead>
                  <TableHead className="text-[11px] font-semibold uppercase tracking-wider">
                    Student
                  </TableHead>
                  <TableHead className="w-28 text-[11px] font-semibold uppercase tracking-wider">
                    Status
                  </TableHead>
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
                      <TableRow
                        key={s.id}
                        className="border-border/40 hover:bg-accent/40 transition-colors"
                      >
                        <TableCell className="pl-6 font-mono text-xs text-muted-foreground w-16">
                          {s.rollNumber || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8 shrink-0">
                              <AvatarImage src={s.profilePicUrl} />
                              <AvatarFallback className="text-xs bg-muted font-semibold">
                                {s.name?.[0] ?? "?"}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-sm font-medium">{s.name}</div>
                              <div className="text-[11px] text-muted-foreground capitalize">
                                {s.gender}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={present ? "present" : "absent"} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                {classStudents.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="py-12 text-center text-sm text-muted-foreground"
                    >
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
