import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatColor = "blue" | "green" | "red" | "orange" | "violet";

const COLOR_MAP: Record<
  StatColor,
  { bg: string; icon: string; bar: string }
> = {
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950/40",
    icon: "text-blue-600 dark:text-blue-400",
    bar: "bg-blue-500",
  },
  green: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    icon: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  red: {
    bg: "bg-red-50 dark:bg-red-950/40",
    icon: "text-red-600 dark:text-red-400",
    bar: "bg-red-500",
  },
  orange: {
    bg: "bg-orange-50 dark:bg-orange-950/40",
    icon: "text-orange-600 dark:text-orange-400",
    bar: "bg-orange-500",
  },
  violet: {
    bg: "bg-violet-50 dark:bg-violet-950/40",
    icon: "text-violet-600 dark:text-violet-400",
    bar: "bg-violet-500",
  },
};

/**
 * Pegawe-style stat card with icon circle, value/total, trend badge, progress bar.
 * Used on the dashboard and attendance report pages.
 */
export function StatCard({
  label,
  value,
  total,
  Icon,
  color,
  trend,
}: {
  label: string;
  value: number;
  total: number;
  Icon: React.ComponentType<{ className?: string }>;
  color: StatColor;
  trend: { value: number; up: boolean } | null;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const colorMap = COLOR_MAP[color];

  return (
    <Card className="shadow-card border-border/60 overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              colorMap.bg,
            )}
          >
            <Icon className={cn("h-5 w-5", colorMap.icon)} />
          </div>
          {trend !== null && (
            <Badge
              variant="outline"
              className={cn(
                "h-5 shrink-0 gap-0.5 border-0 px-1.5 text-[10px] font-semibold",
                trend.up
                  ? "bg-success/10 text-success"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              {trend.up ? (
                <TrendingUp className="h-2.5 w-2.5" />
              ) : (
                <TrendingDown className="h-2.5 w-2.5" />
              )}
              {trend.value}%
            </Badge>
          )}
        </div>
        <div className="mt-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-0.5 flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight">{value}</span>
            <span className="text-sm font-normal text-muted-foreground">
              /{total}
            </span>
          </div>
        </div>
        <div className="mt-3 progress-bar">
          <div
            className={cn("progress-bar-fill", colorMap.bar)}
            style={{ width: `${pct}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Simpler stat tile (icon + label + big number + optional progress bar).
 * Used on the attendance report page.
 */
export function StatTile({
  label,
  value,
  Icon,
  color,
  rate,
}: {
  label: string;
  value: number;
  Icon: React.ComponentType<{ className?: string }>;
  color: StatColor;
  rate?: number;
}) {
  const colorMap = COLOR_MAP[color];

  return (
    <Card className="border-border/60 shadow-card">
      <CardContent className="p-4">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-xl mb-3",
            colorMap.bg,
          )}
        >
          <Icon className={cn("h-4.5 w-4.5", colorMap.icon)} />
        </div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <div className="mt-0.5 text-2xl font-bold tracking-tight">{value}</div>
        {rate !== undefined && (
          <div className="mt-2 progress-bar">
            <div
              className={cn("progress-bar-fill", colorMap.bar)}
              style={{ width: `${rate}%` }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Mini stat for analytics sections (used in the dashboard chart area).
 */
export function MiniStat({
  label,
  value,
  dotClass,
  trend,
  trendUp,
}: {
  label: string;
  value: number;
  dotClass: string;
  trend: number | null;
  trendUp: boolean | null;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5">
      <div className="flex items-center gap-1.5 mb-1">
        <span className={cn("status-dot", dotClass)} />
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="text-lg font-bold tracking-tight">{value}</div>
      {trend !== null && trendUp !== null && (
        <div
          className={cn(
            "flex items-center gap-0.5 text-[10px] font-semibold mt-0.5",
            trendUp ? "text-success" : "text-destructive",
          )}
        >
          {trendUp ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {trend}% of total
        </div>
      )}
    </div>
  );
}
