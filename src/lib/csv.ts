import Papa from "papaparse";
import type { Student, StudentGender, StudentStandard } from "@/lib/types";

const CSV_FIELDS = [
  "name",
  "rollNumber",
  "dob",
  "standard",
  "gender",
  "address",
  "fatherName",
  "motherName",
] as const;

export function exportStudentsCsv(students: Student[], filename = "students.csv") {
  const rows = students.map((s) => ({
    name: s.name ?? "",
    rollNumber: s.rollNumber ?? "",
    dob: s.dob ?? "",
    standard: s.standard ?? "",
    gender: s.gender ?? "",
    address: s.address ?? "",
    fatherName: s.fatherName ?? "",
    motherName: s.motherName ?? "",
  }));
  const csv = Papa.unparse(rows, { columns: [...CSV_FIELDS], quotes: true });
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseStudentsCsv(file: File): Promise<Partial<Student>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows: Partial<Student>[] = results.data
          .filter((r) => r.name && r.name.trim().length > 0)
          .map((r) => ({
            name: r.name.trim(),
            rollNumber: r.rollNumber?.trim() || "",
            dob: r.dob?.trim() || "",
            standard: ((r.standard?.trim() || "8") as StudentStandard),
            gender: ((r.gender?.trim().toLowerCase() || "male") as StudentGender),
            address: r.address?.trim() || "",
            fatherName: r.fatherName?.trim() || "",
            motherName: r.motherName?.trim() || "",
            customFields: [],
            documents: [],
          }));
        resolve(rows);
      },
      error: (err) => reject(err),
    });
  });
}
