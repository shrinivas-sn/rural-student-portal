import { createFileRoute } from "@tanstack/react-router";
import { AttendanceScanner } from "@/components/attendance/attendance-scanner";

export const Route = createFileRoute("/_app/attendance")({
  component: AttendancePage,
});

function AttendancePage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          Mark Attendance
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          AI face recognition will identify students from the camera and mark them present automatically.
        </p>
      </div>
      <AttendanceScanner />
    </div>
  );
}
