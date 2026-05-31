import { createFileRoute } from "@tanstack/react-router";
import { AttendanceScanner } from "@/components/attendance/attendance-scanner";
import { PageHeader } from "@/components/common/page-header";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_app/attendance/")({
  component: AttendancePage,
});

function AttendancePage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <PageHeader
        title={t("page.markAttendance.title")}
        subtitle={t("page.markAttendance.subtitle")}
      />
      <AttendanceScanner />
    </div>
  );
}
