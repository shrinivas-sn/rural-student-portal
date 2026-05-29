import { createFileRoute, Outlet } from "@tanstack/react-router";

// Layout shell so /marks (index) and /marks/$classId (entry) can coexist —
// mirrors the attendance.tsx pattern.
export const Route = createFileRoute("/_app/marks")({
  component: () => <Outlet />,
});