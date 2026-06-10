// Student Progress Report Card — single-page PDF using jsPDF.
// Pure helper; receives all data via params (no Firestore reads).
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Student, TestRecord, GradeBand } from "@/lib/types";
import { formatIndianDate } from "@/lib/date-format";

function band(pct: number | null): GradeBand {
  if (pct === null) return "Absent";
  if (pct >= 85) return "Distinction";
  if (pct >= 60) return "First Class";
  if (pct >= 35) return "Pass";
  return "Fail";
}

export interface ReportCardInput {
  student: Student;
  tests: TestRecord[];                                 // every test for this class
  attendance?: { present: number; working: number };   // optional summary block
  monthLabel?: string;
}

export function generateStudentReportCardPdf({
  student,
  tests,
  attendance,
  monthLabel,
}: ReportCardInput) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;

  // ── Header ──
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, W, 18, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("GOVERNMENT HIGH SCHOOL — KOTABAGI", W / 2, 8, { align: "center" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Student Progress Card", W / 2, 14, { align: "center" });
  doc.setTextColor(0, 0, 0);

  // ── Student info ──
  let y = 26;
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(student.name ?? "—", 14, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(
    `Class ${student.standard}  ·  Roll No. ${student.rollNumber ?? "—"}  ·  DOB ${formatIndianDate(student.dob)}`,
    14,
    y + 5,
  );
  doc.setTextColor(0, 0, 0);

  // ── Results table — one row per (subject, testName) that includes this student ──
  y += 12;
  const rows = tests
    .filter(
      (t) =>
        Object.prototype.hasOwnProperty.call(t.scores, student.id) ||
        t.absents.includes(student.id),
    )
    .sort(
      (a, b) =>
        a.subject.localeCompare(b.subject) ||
        a.date.localeCompare(b.date),
    )
    .map((t) => {
      const isAbsent = t.absents.includes(student.id);
      const score = t.scores[student.id];
      const pct =
        !isAbsent && typeof score === "number"
          ? Math.round((score / t.totalMarks) * 100)
          : null;
      // class average (present students only)
      const presentScores = Object.values(t.scores).filter(
        (v) => typeof v === "number",
      );
      const classAvg = presentScores.length
        ? (
            presentScores.reduce((a, b) => a + b, 0) / presentScores.length
          ).toFixed(1)
        : "—";
      return [
        t.subject,
        t.testName,
        formatIndianDate(t.date),
        isAbsent ? "—" : String(score),
        String(t.totalMarks),
        pct !== null ? `${pct}%` : "—",
        band(pct),
        classAvg,
      ];
    });

  if (rows.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    doc.text("No test records found for this student.", 14, y + 6);
    doc.setTextColor(0, 0, 0);
    y += 16;
  } else {
    autoTable(doc, {
      startY: y,
      head: [
        [
          "Subject",
          "Test",
          "Date",
          "Score",
          "Max",
          "%",
          "Result",
          "Class Avg",
        ],
      ],
      body: rows,
      theme: "grid",
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: 255,
        fontStyle: "bold",
        fontSize: 9,
      },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
        7: { halign: "right" },
      },
      margin: { left: 14, right: 14 },
    });
    // @ts-expect-error — jspdf-autotable monkey-patches lastAutoTable
    y = (doc.lastAutoTable?.finalY ?? y) + 8;
  }

  // ── Attendance summary ──
  if (attendance) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Attendance Summary", 14, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const pct =
      attendance.working > 0
        ? Math.round((attendance.present / attendance.working) * 100)
        : 0;
    doc.text(
      `${monthLabel ?? "This month"}: ${attendance.present} / ${attendance.working} working days (${pct}%)`,
      14,
      y + 2,
    );
    y += 12;
  }

  // ── Signature blocks ──
  if (y < 250) y = 250;
  doc.setDrawColor(180, 180, 180);
  doc.line(20, y, 80, y);
  doc.line(130, y, 190, y);
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  doc.text("Class Teacher", 50, y + 5, { align: "center" });
  doc.text("Headmaster", 160, y + 5, { align: "center" });

  // ── Footer ──
  doc.setFontSize(8);
  doc.setTextColor(160, 160, 160);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-IN")} — Student Portal`,
    14,
    287,
  );

  doc.save(
    `Report_Card_${(student.name ?? "Student").replace(/\s+/g, "_")}_Class${student.standard}.pdf`,
  );
}