// Student profile page — read-only view of the student's own record.
// Reuses the existing generateStudentProfilePdf function for PDF download.
import { createFileRoute } from "@tanstack/react-router";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { FileDown, Info } from "lucide-react";
import { formatIndianDate } from "@/lib/date-format";
import { generateStudentProfilePdf } from "@/lib/pdf-student";
import { toast } from "sonner";

export const Route = createFileRoute("/student/profile")({
  component: StudentProfilePage,
});

function StudentProfilePage() {
  const { session } = useStudentAuth();
  const student = session!.student;

  const handleDownloadPdf = async () => {
    try {
      await generateStudentProfilePdf(student);
    } catch {
      toast.error("Could not generate PDF. Please try again.");
    }
  };

  const fields: Array<[string, string]> = [
    ["Full Name", student.name ?? "–"],
    ["Class", `Class ${student.standard}`],
    ["Roll Number", student.rollNumber ?? "–"],
    ["Gender", student.gender === "male" ? "Male" : "Female"],
    ["Date of Birth", formatIndianDate(student.dob)],
    ...(student.fatherName ? [["Father's Name", student.fatherName] as [string, string]] : []),
    ...(student.motherName ? [["Mother's Name", student.motherName] as [string, string]] : []),
    ...(student.address ? [["Address", student.address] as [string, string]] : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">My Profile</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Your personal details as registered in school.
        </p>
      </div>

      {/* Photo + name card */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-border">
              <AvatarImage src={student.profilePicUrl ?? ""} alt={student.name} />
              <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                {student.name?.[0]?.toUpperCase() ?? "S"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold truncate">{student.name}</h2>
              <p className="text-[12px] text-muted-foreground">
                Class {student.standard} · Roll No. {student.rollNumber}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {student.gender === "male" ? "Male" : "Female"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details list */}
      <Card className="border-border/60 shadow-card">
        <CardContent className="p-4 divide-y divide-border/50">
          {fields.map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0 text-sm">
              <span className="text-muted-foreground shrink-0">{label}</span>
              <span className="font-semibold text-right">{value}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Custom fields */}
      {student.customFields && student.customFields.length > 0 && (
        <Card className="border-border/60 shadow-card">
          <CardContent className="p-4 divide-y divide-border/50">
            <p className="pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Additional Information
            </p>
            {student.customFields.map((field) => (
              <div key={field.name} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                <span className="text-muted-foreground shrink-0">{field.name}</span>
                <span className="font-semibold text-right">{field.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Download PDF */}
      <Button
        variant="outline"
        className="w-full rounded-xl gap-2"
        onClick={handleDownloadPdf}
      >
        <FileDown className="h-4 w-4" />
        Download Profile PDF
      </Button>

      {/* Info note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-muted/20 px-4 py-3 text-[12px] text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          If any of your details are incorrect, please contact your class teacher to update your information.
        </span>
      </div>
    </div>
  );
}
