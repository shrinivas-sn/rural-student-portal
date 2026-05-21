import { cn } from "@/lib/utils";

type StatusType = "present" | "absent" | "late" | "muted";

const STATUS_MAP: Record<StatusType, { dot: string; badge: string; label: string }> = {
  present: {
    dot: "status-dot-success",
    badge: "bg-success/10 text-success",
    label: "Present",
  },
  absent: {
    dot: "status-dot-destructive",
    badge: "bg-destructive/10 text-destructive",
    label: "Absent",
  },
  late: {
    dot: "status-dot-warning",
    badge: "bg-warning/10 text-warning",
    label: "Late",
  },
  muted: {
    dot: "status-dot-muted",
    badge: "bg-muted text-muted-foreground",
    label: "—",
  },
};

/**
 * Consistent status badge with dot indicator.
 * Used in attendance tables and student profile cards.
 */
export function StatusBadge({
  status,
  label,
  className,
}: {
  status: StatusType;
  label?: string;
  className?: string;
}) {
  const config = STATUS_MAP[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        config.badge,
        className,
      )}
    >
      <span className={cn("status-dot", config.dot)} />
      {label ?? config.label}
    </span>
  );
}
