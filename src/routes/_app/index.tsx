import { createFileRoute, Link } from "@tanstack/react-router";
import { useStudents, useAttendanceForDate } from "@/hooks/use-students";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  GraduationCap,
  UserCheck,
  UserX,
  TrendingUp,
  TrendingDown,
  Filter,
  Download,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useMemo } from "react";
import { format, subDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/")({
  component: Dashboard,
});

function Dashboard() {
  const { data: students = [], isLoading } = useStudents();
  const today = format(new Date(), "yyyy-MM-dd");
  const { data: attendance = [] } = useAttendanceForDate(today);

  const stats = useMemo(() => {
    const total = students.length;
    const byClass = (cls: string) =>
      students.filter((s) => s.standard === cls).length;

    // Dedupe attendance by studentId
    const uniquePresent = new Set(
      (attendance as unknown as Array<{ studentId: string }>).map(
        (a) => a.studentId,
      ),
    );
    const presentToday = uniquePresent.size;
    const absentToday = total - presentToday;

    return {
      total,
      c8: byClass("8"),
      c9: byClass("9"),
      c10: byClass("10"),
      presentToday,
      absentToday,
    };
  }, [students, attendance]);

  // Class-level present counts
  const classPresent = useMemo(() => {
    return ["8", "9", "10"].map((cls) => {
      const present = new Set(
        (
          attendance as unknown as Array<{
            studentId: string;
            class: string;
          }>
        )
          .filter((a) => a.class === cls)
          .map((a) => a.studentId),
      ).size;
      const total = students.filter((s) => s.standard === cls).length;
      return { cls, present, total };
    });
  }, [attendance, students]);

  // Mock weekly data for the bar chart (days leading up to today)
  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const isToday = i === 6;
      return {
        day: format(d, "EEE"),
        present: isToday ? stats.presentToday : 0,
        absent: isToday ? stats.absentToday : 0,
      };
    });
  }, [stats]);

  // Last 5 attendance records for "Recent Activity"
  const recentActivity = useMemo(() => {
    const typedAttendance = attendance as unknown as Array<{
      studentId: string;
      class: string;
    }>;
    const seen = new Set<string>();
    const recent: typeof typedAttendance = [];
    for (const a of typedAttendance) {
      if (!seen.has(a.studentId)) {
        seen.add(a.studentId);
        recent.push(a);
      }
      if (recent.length >= 5) break;
    }
    return recent.map((a) => ({
      ...a,
      student: students.find((s) => s.id === a.studentId),
    }));
  }, [attendance, students]);

  const attendanceRate =
    stats.total > 0
      ? Math.round((stats.presentToday / stats.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          Dashboard Overview
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Monitor student attendance in real-time
        </p>
      </div>

      {/* ── Stat Cards Row ── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {isLoading && students.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-2xl" />
          ))
        ) : (
          <>
            <StatCard
              label="Present Today"
              value={stats.presentToday}
              total={stats.total}
              Icon={UserCheck}
              color="blue"
              trend={{ value: attendanceRate, up: attendanceRate >= 75 }}
            />
            <StatCard
              label="Absent Today"
              value={stats.absentToday}
              total={stats.total}
              Icon={UserX}
              color="red"
              trend={{ value: 100 - attendanceRate, up: false }}
            />
            <StatCard
              label="Total Students"
              value={stats.total}
              total={stats.total}
              Icon={Users}
              color="green"
              trend={null}
            />
            <StatCard
              label="Classes"
              value={3}
              total={3}
              Icon={GraduationCap}
              color="orange"
              trend={null}
            />
          </>
        )}
      </div>

      {/* ── Main content grid ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── Left/center: Attendance table + chart ── */}
        <div className="space-y-6 lg:col-span-2">
          {/* Today's Attendance Table */}
          <Card className="shadow-card border-border/60">
            <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
              <div>
                <CardTitle className="text-base font-semibold">
                  Today's Attendance
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {format(new Date(), "EEEE, d MMMM yyyy")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs gap-1">
                  <Filter className="h-3.5 w-3.5" />
                  Filter
                </Button>
                <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs gap-1">
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {/* Table header */}
              <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-2 px-4 py-2 border-y border-border/60 bg-muted/40">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Class
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-center">
                  Present
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-center">
                  Absent
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground text-right">
                  Status
                </span>
              </div>
              {/* Table rows */}
              <div className="divide-y divide-border/40">
                {classPresent.map(({ cls, present, total }, idx) => {
                  const absent = total - present;
                  const pct = total > 0 ? Math.round((present / total) * 100) : 0;
                  const isGood = pct >= 75;
                  return (
                    <Link
                      key={cls}
                      to="/attendance/$classId"
                      params={{ classId: cls }}
                      className="grid grid-cols-[2fr_1fr_1fr_1fr] items-center gap-2 px-4 py-3.5 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white",
                            idx === 0
                              ? "bg-blue-500"
                              : idx === 1
                                ? "bg-violet-500"
                                : "bg-emerald-500",
                          )}
                        >
                          {cls}
                        </div>
                        <div>
                          <div className="text-sm font-semibold">Class {cls}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {total} students
                          </div>
                        </div>
                      </div>
                      <div className="text-center">
                        <span className="text-sm font-semibold text-success">
                          {present}
                        </span>
                      </div>
                      <div className="text-center">
                        <span className="text-sm font-semibold text-destructive">
                          {absent}
                        </span>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            isGood
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive",
                          )}
                        >
                          <span
                            className={cn(
                              "status-dot",
                              isGood ? "status-dot-success" : "status-dot-destructive",
                            )}
                          />
                          {pct}%
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
              {/* View all link */}
              <div className="border-t border-border/60 px-4 py-3">
                <Link
                  to="/reports"
                  className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  View All Reports <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Attendance Analytics Chart */}
          <Card className="shadow-card border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">
                  Attendance Analytics
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Track attendance trends over time
                </p>
              </div>
            </CardHeader>
            <CardContent>
              {/* Mini stat row */}
              <div className="mb-4 grid grid-cols-3 gap-3">
                <MiniStat
                  label="Avg Present"
                  value={stats.presentToday}
                  dotClass="status-dot-success"
                  trend={attendanceRate}
                  trendUp={attendanceRate >= 75}
                />
                <MiniStat
                  label="Avg Absent"
                  value={stats.absentToday}
                  dotClass="status-dot-destructive"
                  trend={100 - attendanceRate}
                  trendUp={false}
                />
                <MiniStat
                  label="Total"
                  value={stats.total}
                  dotClass="status-dot-muted"
                  trend={null}
                  trendUp={null}
                />
              </div>
              {/* Bar chart */}
              <div style={{ height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyData}
                    barGap={2}
                    barCategoryGap="35%"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--color-border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid var(--color-border)",
                        background: "var(--color-card)",
                        boxShadow: "var(--shadow-card)",
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="present"
                      name="Present"
                      fill="var(--color-primary)"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="absent"
                      name="Absent"
                      fill="var(--color-destructive)"
                      radius={[6, 6, 0, 0]}
                      fillOpacity={0.7}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Right column ── */}
        <div className="space-y-6">
          {/* Class Quick Stats */}
          <Card className="shadow-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Class Overview
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Student distribution by class
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { cls: "8", count: stats.c8, color: "bg-blue-500", label: "Class 8" },
                { cls: "9", count: stats.c9, color: "bg-violet-500", label: "Class 9" },
                { cls: "10", count: stats.c10, color: "bg-emerald-500", label: "Class 10" },
              ].map(({ cls, count, color, label }) => {
                const pct =
                  stats.total > 0
                    ? Math.round((count / stats.total) * 100)
                    : 0;
                return (
                  <Link
                    key={cls}
                    to="/class/$classId"
                    params={{ classId: cls }}
                    className="block group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium group-hover:text-primary transition-colors">
                        {label}
                      </span>
                      <span className="text-sm font-bold">
                        {count}
                        <span className="text-xs font-normal text-muted-foreground">
                          /{stats.total}
                        </span>
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className={cn("progress-bar-fill", color)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="shadow-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                Recent Activity
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Latest attendance marks today
              </p>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {recentActivity.length === 0 ? (
                <div className="px-4 pb-4 text-center text-sm text-muted-foreground">
                  No attendance marked yet today.
                </div>
              ) : (
                <div className="divide-y divide-border/40">
                  {recentActivity.map((a) =>
                    a.student ? (
                      <Link
                        key={a.student.id}
                        to="/student/$studentId"
                        params={{ studentId: a.student.id }}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors"
                      >
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage src={a.student.profilePicUrl} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                            {a.student.name?.[0] ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">
                            {a.student.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Class {a.student.standard}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                          <span className="status-dot status-dot-success" />
                          Present
                        </span>
                      </Link>
                    ) : null,
                  )}
                </div>
              )}
              <div className="border-t border-border/60 px-4 py-3">
                <Link
                  to="/attendance"
                  className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Mark Attendance <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   Stat Card — Pegawe style with icon circle, number /total,
   percentage badge, and progress bar.
──────────────────────────────────────────────────────── */
function StatCard({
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
  Icon: any;
  color: "blue" | "green" | "red" | "orange";
  trend: { value: number; up: boolean } | null;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;

  const colorMap = {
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
  }[color];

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

/* ────────────────────────────────────────────────────────
   Mini stat for analytics section
──────────────────────────────────────────────────────── */
function MiniStat({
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
