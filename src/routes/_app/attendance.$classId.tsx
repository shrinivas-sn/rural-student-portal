import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
import { Download } from "lucide-react";

export const Route = createFileRoute("/_app/attendance/$classId")({
  component: AttendanceReport,
});

function AttendanceReport() {
  const { classId } = Route.useParams();
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const { data: students = [] } = useStudents();
  const { data: attendance = [] } = useAttendanceForDate(date);

  const classStudents = students.filter((s) => s.standard === classId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Class {classId} — Attendance Report
        </h1>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">Filter</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-40"
            />
            <Button
              size="sm"
              onClick={() =>
                generateAttendancePdf({
                  classId,
                  date,
                  students,
                  attendance: attendance as any,
                })
              }
            >
              <Download className="mr-1 h-4 w-4" /> PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Roll</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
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
                  const present = (attendance as any[]).some(
                    (r) => r.studentId === s.id,
                  );
                  return (
                    <TableRow key={s.id}>
                      <TableCell>{s.rollNumber || "—"}</TableCell>
                      <TableCell>{s.name}</TableCell>
                      <TableCell>
                        {present ? (
                          <Badge>Present</Badge>
                        ) : (
                          <Badge variant="destructive">Absent</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
