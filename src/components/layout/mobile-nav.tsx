import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ScanFace, Smile, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Home", Icon: LayoutDashboard, match: (p: string) => p === "/" },
  {
    to: "/class/$classId",
    params: { classId: "8" },
    label: "Classes",
    Icon: GraduationCap,
    match: (p: string) => p.startsWith("/class") || p.startsWith("/students") || p.startsWith("/student"),
  },
  {
    to: "/attendance",
    label: "Attendance",
    Icon: ScanFace,
    match: (p: string) => p.startsWith("/attendance"),
  },
  { to: "/mood", label: "Mood", Icon: Smile, match: (p: string) => p.startsWith("/mood") },
] as const;

export function MobileNav() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-4">
        {items.map((it) => {
          const active = it.match(pathname);
          const Icon = it.Icon;
          return (
            <li key={it.label}>
              <Link
                to={it.to}
                params={"params" in it ? (it.params as any) : undefined}
                aria-label={it.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors active:scale-95",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
