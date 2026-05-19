// PDF report generation — preserves logic from app-code/js/main.js generatePDFReport.
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Student } from "@/lib/types";

interface AttendanceRecord {
  studentId: string;
  date?: string;
}

export function generateAttendancePdf({
  classId,
  date,
  students,
  attendance,
}: {
  classId: string;
  date: string;
  students: Student[];
  attendance: AttendanceRecord[];
}) {
  const doc = new jsPDF();
  const activeStudents = students.filter((s) => s.standard === classId);

  // Defensive: only consider records that match the requested date. Protects
  // against callers passing unfiltered data and against any duplicate records
  // for other dates leaking in.
  const dayRecords = attendance.filter((r) => !r.date || r.date === date);

  const tableData = activeStudents.map((student) => {
    const record = dayRecords.find((r) => r.studentId === student.id);
    const status = record ? "Present" : "Absent";
    const rollNo = student.rollNumber || "N/A";
    return [student.name, rollNo, `${student.standard}th`, status];
  });

  tableData.sort(
    (a, b) => (parseInt(a[1] as string) || 9999) - (parseInt(b[1] as string) || 9999),
  );

  doc.setFontSize(18);
  doc.text(`Daily Attendance Report: Class ${classId}`, 14, 20);
  doc.setFontSize(12);
  doc.text(`Date: ${date}`, 14, 30);
  doc.text(`Total Students: ${activeStudents.length}`, 14, 36);

  autoTable(doc, {
    head: [["Student Name", "Roll No", "Class", "Status"]],
    body: tableData,
    startY: 45,
    theme: "grid",
    headStyles: { fillColor: [66, 133, 244] },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 3) {
        if (data.cell.raw === "Absent") data.cell.styles.textColor = [220, 53, 69];
        else data.cell.styles.textColor = [40, 167, 69];
      }
    },
  });

  const timeString = new Date()
    .toLocaleTimeString("en-GB", { hour12: false })
    .replace(/:/g, "");
  doc.save(`Attendance_Class${classId}_${date}_${timeString}.pdf`);
}
