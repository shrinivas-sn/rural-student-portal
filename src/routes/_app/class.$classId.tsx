import { createFileRoute, Link } from "@tanstack/react-router";
import { useStudents } from "@/hooks/use-students";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, User, ChevronRight, TableProperties } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common/page-header";

export const Route = createFileRoute("/_app/class/$classId")({
  component: ClassView,
});

function ClassView() {
  const { classId } = Route.useParams();
  const { data: students = [] } = useStudents();
  const inClass = students.filter((s) => s.standard === classId);
  const boys = inClass.filter((s) => s.gender === "male");
  const girls = inClass.filter((s) => s.gender === "female");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Class ${classId}`}
        subtitle={`${inClass.length} students enrolled`}
      >
        {/* Bulk Edit — removes this button to disable the feature */}
        <Button variant="outline" size="sm" className="rounded-xl gap-1.5" asChild>
          <Link to="/bulk-edit/$classId" params={{ classId }}>
            <TableProperties className="h-4 w-4" />
            Bulk Edit
          </Link>
        </Button>
      </PageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="col-span-2 border-border/60 shadow-card sm:col-span-1">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40">
                <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total Students
                </div>
                <div className="text-2xl font-bold tracking-tight">
                  {inClass.length}
                </div>
              </div>
            </div>
            <div className="mt-3 progress-bar">
              <div className="progress-bar-fill bg-blue-500" style={{ width: "100%" }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Boys / Girls Section Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GenderCard
          to="/students/$classId/$gender"
          params={{ classId, gender: "male" }}
          label="Boys"
          count={boys.length}
          total={inClass.length}
          Icon={User}
          color="blue"
        />
        <GenderCard
          to="/students/$classId/$gender"
          params={{ classId, gender: "female" }}
          label="Girls"
          count={girls.length}
          total={inClass.length}
          Icon={Users}
          color="pink"
        />
      </div>
    </div>
  );
}

function GenderCard({
  to,
  params,
  label,
  count,
  total,
  Icon,
  color,
}: {
  to: any;
  params: any;
  label: string;
  count: number;
  total: number;
  Icon: any;
  color: "blue" | "pink";
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const colorMap = {
    blue: {
      bg: "bg-blue-50 dark:bg-blue-950/40",
      icon: "text-blue-600 dark:text-blue-400",
      bar: "bg-blue-500",
      badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    },
    pink: {
      bg: "bg-pink-50 dark:bg-pink-950/40",
      icon: "text-pink-600 dark:text-pink-400",
      bar: "bg-pink-500",
      badge: "bg-pink-500/10 text-pink-700 dark:text-pink-300",
    },
  }[color];

  return (
    <Link to={to} params={params} className="group block">
      <Card className="border-border/60 shadow-card transition-all group-hover:border-primary/30 group-hover:shadow-elegant">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl",
                  colorMap.bg,
                )}
              >
                <Icon className={cn("h-6 w-6", colorMap.icon)} />
              </div>
              <div>
                <div className="text-base font-semibold">{label}</div>
                <div className="text-[11px] text-muted-foreground">
                  {count} students · {pct}% of class
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary mt-1" />
          </div>

          <div className="mt-5">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tracking-tight">{count}</span>
              <span className="text-sm font-normal text-muted-foreground">
                / {total} total
              </span>
            </div>
          </div>

          <div className="mt-3 progress-bar">
            <div
              className={cn("progress-bar-fill", colorMap.bar)}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-3">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
                colorMap.badge,
              )}
            >
              View students →
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
