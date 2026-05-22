// Monthly attendance PDF — full class register for an entire month.
// Uses jsPDF + jspdf-autotable (both already installed).
// Completely separate from pdf.ts (daily report) — no shared code.
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Student } from "@/lib/types";

interface AttendanceRecord {
  studentId: string;
  date: string; // "yyyy-MM-dd"
}

/**
 * Generates and downloads a monthly attendance register PDF.
 * Rows = students sorted by roll number.
 * Columns = each day of the month (1–31).
 * Cell value = "P" (present), "A" (absent), or "–" (no school / future date).
 */
export function generateMonthlyAttendancePdf({
  classId,
  month, // "yyyy-MM" e.g. "2026-05"
  students,
  attendance,
}: {
  classId: string;
  month: string;
  students: Student[];
  attendance: AttendanceRecord[];
}) {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const today = new Date().toISOString().slice(0, 10);

  // Students for this class sorted by roll number
  const classStudents = students
    .filter((s) => s.standard === classId)
    .slice()
    .sort(
      (a, b) =>
        (parseInt(a.rollNumber ?? "9999") || 9999) -
        (parseInt(b.rollNumber ?? "9999") || 9999),
    );

  // Build a Set of "studentId|date" for O(1) lookup
  const presentSet = new Set(
    attendance
      .filter((r) => r.date?.startsWith(month))
      .map((r) => `${r.studentId}|${r.date}`),
  );

  // Column headers: Name, Roll, then day numbers
  const dayNums = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const head = [["Name", "Roll", ...dayNums.map(String)]];

  // Row data
  const body = classStudents.map((s) => {
    const cells: string[] = [s.name ?? "—", s.rollNumber ?? "—"];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (dateStr > today) {
        cells.push("–"); // future date
      } else {
        cells.push(presentSet.has(`${s.id}|${dateStr}`) ? "P" : "A");
      }
    }
    return cells;
  });

  // Summary row at the bottom
  const summaryRow: string[] = ["TOTAL PRESENT", ""];
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (dateStr > today) {
      summaryRow.push("–");
    } else {
      const count = classStudents.filter((s) =>
        presentSet.has(`${s.id}|${dateStr}`),
      ).length;
      summaryRow.push(String(count));
    }
  }
  body.push(summaryRow);

  const monthLabel = new Date(year, mon - 1, 1).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Header
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, 297, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("GHS Kotabagi — Monthly Attendance Register", 14, 9);
  doc.setFont("helvetica", "normal");
  doc.text(`Class ${classId}  ·  ${monthLabel}`, 297 - 14, 9, { align: "right" });
  doc.setTextColor(0, 0, 0);

  doc.setFontSize(11);
  doc.text(`Class ${classId} — ${monthLabel}`, 14, 22);
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Total students: ${classStudents.length}  ·  P = Present  ·  A = Absent  ·  – = Future`, 14, 28);
  doc.setTextColor(0, 0, 0);

  autoTable(doc, {
    head,
    body,
    startY: 32,
    theme: "grid",
    headStyles: { fillColor: [59, 130, 246], fontSize: 7, halign: "center" },
    bodyStyles: { fontSize: 7, halign: "center" },
    columnStyles: {
      0: { halign: "left", cellWidth: 32 },
      1: { cellWidth: 10 },
    },
    didParseCell(data) {
      if (data.section === "body") {
        if (data.cell.raw === "P") {
          data.cell.styles.textColor = [22, 163, 74]; // green
          data.cell.styles.fontStyle = "bold";
        } else if (data.cell.raw === "A") {
          data.cell.styles.textColor = [220, 53, 69]; // red
        }
        // Style the summary row
        if (data.row.index === body.length - 1) {
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fillColor = [241, 245, 249];
        }
      }
    },
  });

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(160, 160, 160);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-IN")} — GHS Kotabagi Student Portal`,
    14,
    200,
  );

  doc.save(`Monthly_Attendance_Class${classId}_${month}.pdf`);
}
