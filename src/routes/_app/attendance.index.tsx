import { createFileRoute } from "@tanstack/react-router";
import { AttendanceScanner } from "@/components/attendance/attendance-scanner";
import { PageHeader } from "@/components/common/page-header";

export const Route = createFileRoute("/_app/attendance/")({
  component: AttendancePage,
});

function AttendancePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Mark Attendance"
        subtitle="AI face recognition will identify students from the camera and mark them present automatically."
      />
      <AttendanceScanner />
    </div>
  );
}
