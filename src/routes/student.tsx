// Student portal layout — completely separate from the staff _app.tsx layout.
// Uses a sticky header + bottom navigation bar (mobile-first design).
// Redirects to /student-login if no active student session.
import { createFileRoute, Outlet, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { useStudentNotices } from "@/hooks/use-student-data";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, CalendarDays, User, Bell, LogOut, Pin, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { LanguageToggle } from "@/components/common/language-toggle";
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
  { to: "/student", labelKey: "student.dashboard", icon: LayoutDashboard },
  { to: "/student/attendance", labelKey: "student.attendance", icon: CalendarDays },
  { to: "/student/results", labelKey: "student.academics", icon: GraduationCap },
  { to: "/student/notices", labelKey: "student.events", icon: Bell },
  { to: "/student/profile", labelKey: "student.profile", icon: User },
] as const;

// ── localStorage helpers for unread tracking ─────────────────────────────────
function getLastReadKey(studentId: string) {
  return `ghs_notices_lastread_${studentId}`;
}
function getLastReadAt(studentId: string): number {
  try {
    const v = localStorage.getItem(getLastReadKey(studentId));
    return v ? parseInt(v, 10) : 0;
  } catch {
    return 0;
  }
}
function persistLastReadAt(studentId: string) {
  try {
    localStorage.setItem(getLastReadKey(studentId), Date.now().toString());
  } catch {}
}

// ── Relative time helper ──────────────────────────────────────────────────────
function timeAgo(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function StudentLayout() {
  const { isLoggedIn, session, logout } = useStudentAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: allNotices = [] } = useStudentNotices();

  const [bellOpen, setBellOpen] = useState(false);
  const [lastReadAt, setLastReadAt] = useState<number>(0);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Redirect to login if no session
  useEffect(() => {
    if (!isLoggedIn) navigate({ to: "/student-login" });
  }, [isLoggedIn, navigate]);

  // Load lastReadAt from localStorage on mount
  useEffect(() => {
    if (session?.studentId) {
      setLastReadAt(getLastReadAt(session.studentId));
    }
  }, [session?.studentId]);

  // Close popover on outside click
  useEffect(() => {
    if (!bellOpen) return;
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [bellOpen]);

  if (!isLoggedIn || !session) return null;

  const student = session.student;

  // Filter notices relevant to this student's class or "all"
  const myNotices = allNotices.filter(
    (n) => !n.targetClass || n.targetClass === "all" || n.targetClass === student.standard,
  );

  // Unread = notices newer than lastReadAt
  const unreadCount = myNotices.filter((n) => {
    if (!n.createdAt) return false;
    return n.createdAt.toDate().getTime() > lastReadAt;
  }).length;

  const handleBellClick = () => {
    if (!bellOpen && session.studentId) {
      // Mark all as read when opening popover
      persistLastReadAt(session.studentId);
      setLastReadAt(Date.now());
    }
    setBellOpen((prev) => !prev);
  };

  const handleLogout = () => {
    logout();
    toast.info(t("student.signedOutToast"));
    navigate({ to: "/student-login" });
  };

  // Latest 4 notices for the popover preview
  const previewNotices = myNotices.slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Student info */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-sm font-bold">
              {student.name?.[0]?.toUpperCase() ?? "S"}
            </div>
            <div className="leading-tight">
              <p className="text-[13px] font-semibold">{student.name}</p>
              <p className="text-[10px] text-muted-foreground">
                {t("student.classLabel")} {student.standard} · {t("student.rollNo")} {student.rollNumber}
              </p>
            </div>
          </div>

          {/* ── Inline nav pills (hidden on small screens, shown md+) ── */}
          <nav className="hidden md:flex flex-1 items-center justify-center gap-1.5 overflow-x-auto px-3 scrollbar-none">
            {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => {
              const isActive =
                pathname === to ||
                (to === "/student" && (pathname === "/student" || pathname === "/student/"));
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "group flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground hover:scale-[1.03] active:scale-95",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-transform",
                      isActive ? "scale-110" : "group-hover:scale-110",
                    )}
                  />
                  <span className="tracking-wide">{t(labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right actions: Bell + Logout */}
          <div className="flex items-center gap-1 shrink-0">
            <LanguageToggle className="mr-1" />
            {/* ── Notification Bell ── */}
            <div className="relative" ref={popoverRef}>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-7 w-7 text-muted-foreground hover:text-foreground"
                title={t("common.notifications")}
                onClick={handleBellClick}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white leading-none">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>

              {/* Popover panel */}
              {bellOpen && (
                <div className="absolute right-0 top-9 z-50 w-72 rounded-2xl border border-border bg-background shadow-xl">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <p className="text-sm font-semibold">{t("common.notifications")}</p>
                    {unreadCount === 0 && (
                      <span className="text-[10px] text-muted-foreground">{t("student.allCaughtUp")}</span>
                    )}
                  </div>

                  {previewNotices.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                      {t("student.noNotices")}
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {previewNotices.map((n) => {
                        const isUnread = n.createdAt
                          ? n.createdAt.toDate().getTime() > lastReadAt
                          : false;
                        return (
                          <li
                            key={n.id}
                            className={cn("px-4 py-3", isUnread && "bg-primary/5")}
                          >
                            <div className="flex items-start gap-2">
                              {n.pinned && (
                                <Pin className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-medium leading-tight truncate">
                                  {n.title}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                                  {n.body}
                                </p>
                                <p className="mt-1 text-[10px] text-muted-foreground">
                                  {n.createdBy} ·{" "}
                                  {n.createdAt ? timeAgo(n.createdAt.toDate()) : ""}
                                </p>
                              </div>
                              {isUnread && (
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="border-t border-border px-4 py-2.5">
                    <Link
                      to="/student/notices"
                      className="block text-center text-xs font-medium text-primary hover:underline"
                      onClick={() => setBellOpen(false)}
                    >
                      {t("student.viewAllNotices")}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Sign out with confirmation */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  title={t("common.signOut")}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("common.signOutQuestion")}</AlertDialogTitle>
                  <AlertDialogDescription>{t("student.signOutDesc")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">{t("common.cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleLogout}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t("common.signOut")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </header>

      {/* ── Mobile nav pills (visible below md) ── */}
      <nav className="sticky top-[57px] z-20 border-b border-border bg-background/80 backdrop-blur-md md:hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2 scrollbar-none">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => {
            const isActive =
              pathname === to ||
              (to === "/student" && (pathname === "/student" || pathname === "/student/"));
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "group flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground hover:scale-[1.03] active:scale-95",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 transition-transform",
                    isActive ? "scale-110" : "group-hover:scale-110",
                  )}
                />
                <span className="tracking-wide">{t(labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ── Page content ── */}
      <main className="flex-1 overflow-y-auto px-4 py-5">
        <Outlet />
      </main>
    </div>
  );
}
