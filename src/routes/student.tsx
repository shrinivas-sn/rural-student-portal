// Student portal layout — completely separate from the staff _app.tsx layout.
// Uses a sticky header + bottom navigation bar (mobile-first design).
// Redirects to /student-login if no active student session.
import { createFileRoute, Outlet, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, CalendarDays, User, Bell, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/student")({
  component: StudentLayout,
});

const NAV_ITEMS = [
  { to: "/student", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/attendance", label: "Attendance", icon: CalendarDays },
  { to: "/student/notices", label: "Notices", icon: Bell },
  { to: "/student/profile", label: "Profile", icon: User },
] as const;

function StudentLayout() {
  const { isLoggedIn, session, logout } = useStudentAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Redirect to login if no session
  useEffect(() => {
    if (!isLoggedIn) navigate({ to: "/student-login" });
  }, [isLoggedIn, navigate]);

  if (!isLoggedIn || !session) return null;

  const student = session.student;

  const handleLogout = () => {
    logout();
    toast.info("Signed out from Student Portal.");
    navigate({ to: "/student-login" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Student info */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-sm font-bold">
              {student.name?.[0]?.toUpperCase() ?? "S"}
            </div>
            <div className="leading-tight">
              <p className="text-[13px] font-semibold">{student.name}</p>
              <p className="text-[10px] text-muted-foreground">
                Class {student.standard} · Roll No. {student.rollNumber}
              </p>
            </div>
          </div>

          {/* Sign out with confirmation */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Sign out?</AlertDialogTitle>
                <AlertDialogDescription>
                  You will be returned to the login page. Your session will be cleared.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleLogout}
                  className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Sign Out
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      {/* ── Page content — extra bottom padding for fixed nav bar ── */}
      <main className="flex-1 overflow-y-auto px-4 py-5 pb-24">
        <Outlet />
      </main>

      {/* ── Bottom navigation bar (mobile-first) ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/90 backdrop-blur-md">
        <div className="flex items-center justify-around px-2 py-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive =
              pathname === to ||
              // Both "/student" and "/student/" resolve to the dashboard
              (to === "/student" && (pathname === "/student" || pathname === "/student/"));
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex flex-col items-center gap-1 min-w-0 rounded-xl px-3 py-1.5 transition-all",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("h-5 w-5 transition-transform", isActive && "scale-110")}
                />
                <span className="text-[9px] font-semibold uppercase tracking-wide truncate">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
