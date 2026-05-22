// Student profile PDF — generates a printable info card for a single student.
// Uses jsPDF (already installed). No Firestore reads — all data passed in directly.
import jsPDF from "jspdf";
import type { Student } from "@/lib/types";
import { formatIndianDate } from "@/lib/date-format";

/**
 * Generates and downloads a PDF profile card for a student.
 * Gracefully skips the photo if it can't be loaded (e.g. CORS).
 */
export async function generateStudentProfilePdf(student: Student) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  let y = 20;

  // ── Header bar ──
  doc.setFillColor(59, 130, 246); // blue-500
  doc.rect(0, 0, W, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("GHS Kotabagi — Student Portal", 14, 9);
  doc.setFont("helvetica", "normal");
  doc.text("Student Profile Card", W - 14, 9, { align: "right" });
  doc.setTextColor(0, 0, 0);

  y = 24;

  // ── Try to embed profile photo ──
  let photoLoaded = false;
  if (student.profilePicUrl) {
    try {
      const res = await fetch(student.profilePicUrl);
      const blob = await res.blob();
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      doc.addImage(base64, "JPEG", 14, y, 30, 30);
      photoLoaded = true;
    } catch {
      // Photo failed to load — continue without it
    }
  }

  const textX = photoLoaded ? 50 : 14;

  // ── Name & class ──
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(student.name ?? "—", textX, y + 8);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80, 80, 80);
  doc.text(`Class ${student.standard ?? "—"}  ·  ${student.gender === "male" ? "Male" : "Female"}`, textX, y + 16);
  if (student.rollNumber) {
    doc.text(`Roll No. ${student.rollNumber}`, textX, y + 23);
  }
  doc.setTextColor(0, 0, 0);

  y = photoLoaded ? y + 38 : y + 30;

  // ── Divider ──
  doc.setDrawColor(220, 220, 220);
  doc.line(14, y, W - 14, y);
  y += 8;

  // ── Info rows ──
  const rows: [string, string][] = [
    ["Date of Birth", formatIndianDate(student.dob)],
    ["Father's Name", student.fatherName ?? "Not provided"],
    ["Mother's Name", student.motherName ?? "Not provided"],
    ["Address", student.address ?? "Not provided"],
  ];

  doc.setFontSize(10);
  for (const [label, value] of rows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 100, 100);
    doc.text(label, 14, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    // Wrap long values
    const lines = doc.splitTextToSize(value, W - 80);
    doc.text(lines, 80, y);
    y += Math.max(7, lines.length * 6);
  }

  // ── Custom fields ──
  if (student.customFields && student.customFields.length > 0) {
    y += 4;
    doc.setDrawColor(220, 220, 220);
    doc.line(14, y, W - 14, y);
    y += 8;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(59, 130, 246);
    doc.text("Additional Information", 14, y);
    doc.setTextColor(0, 0, 0);
    y += 7;

    doc.setFontSize(10);
    for (const field of student.customFields) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 100, 100);
      doc.text(field.name, 14, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.text(field.value ?? "—", 80, y);
      y += 7;
    }
  }

  // ── Footer ──
  doc.setFontSize(8);
  doc.setTextColor(160, 160, 160);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-IN")} — GHS Kotabagi Student Portal`,
    14,
    285,
  );

  doc.save(`Student_Profile_${student.name?.replace(/\s+/g, "_")}_Class${student.standard}.pdf`);
}
