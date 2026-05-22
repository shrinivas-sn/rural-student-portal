import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ScanFace, Smile, FileBarChart, GraduationCap, Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  match: (p: string) => boolean;
} & (
  | { to: "/"; params?: undefined }
  | { to: "/attendance"; params?: undefined }
  | { to: "/reports"; params?: undefined }
  | { to: "/mood"; params?: undefined }
  | { to: "/notices"; params?: undefined }
  | { to: "/class/$classId"; params: { classId: string } }
);

const items: NavItem[] = [
  {
    to: "/",
    label: "Home",
    Icon: LayoutDashboard,
    match: (p: string) => p === "/",
  },
  {
    to: "/class/$classId",
    params: { classId: "8" },
    label: "Classes",
    Icon: GraduationCap,
    match: (p: string) =>
      p.startsWith("/class") ||
      p.startsWith("/students") ||
      p.startsWith("/student"),
  },
  {
    to: "/attendance",
    label: "Attendance",
    Icon: ScanFace,
    match: (p: string) => p === "/attendance",
  },
  {
    to: "/reports",
    label: "Reports",
    Icon: FileBarChart,
    match: (p: string) =>
      p.startsWith("/reports") || p.startsWith("/attendance/"),
  },
  {
    to: "/notices",
    label: "Notices",
    Icon: Megaphone,
    match: (p: string) => p.startsWith("/notices"),
  },
];

export function MobileNav() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md md:hidden shadow-[0_-1px_12px_0_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.match(pathname);
          const Icon = it.Icon;
          return (
            <li key={it.label}>
              <Link
                to={it.to}
                params={it.params as any}
                aria-label={it.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold tracking-tight transition-all active:scale-95",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {/* Active indicator line at top */}
                {active && (
                  <span className="absolute top-0 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-primary" />
                )}
                {/* Icon with background on active */}
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-xl transition-all",
                    active ? "bg-primary/10" : "",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 transition-all",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                </span>
                <span>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
