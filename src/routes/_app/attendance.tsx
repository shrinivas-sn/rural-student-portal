import { createFileRoute, Outlet } from "@tanstack/react-router";

// This file exists ONLY to be the parent layout route for /attendance/* children.
// It renders <Outlet /> so that:
//   /attendance        → attendance.index.tsx (the scanner)
//   /attendance/:id    → attendance.$classId.tsx (the report)
// Without this transparent shell, TanStack Router would make the scanner
// render as the layout wrapper for the report page.
export const Route = createFileRoute("/_app/attendance")({
  component: () => <Outlet />,
});
