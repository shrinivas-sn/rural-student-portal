import { createFileRoute } from "@tanstack/react-router";
import { AttendanceScanner } from "@/components/attendance/attendance-scanner";

export const Route = createFileRoute("/_app/attendance")({
  component: AttendancePage,
});

function AttendancePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mark Attendance</h1>
        <p className="text-sm text-muted-foreground">
          AI face recognition will identify students from the camera and mark them present.
        </p>
      </div>
      <AttendanceScanner />
    </div>
  );
}
