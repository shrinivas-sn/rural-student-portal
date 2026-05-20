import { createFileRoute, Link } from "@tanstack/react-router";
import { useStudents, useAttendanceForDate } from "@/hooks/use-students";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, GraduationCap, UserCheck, Sparkles } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { useMemo } from "react";
import { format } from "date-fns";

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
    // Dedupe attendance by studentId so duplicate records never inflate counts.
    const uniquePresent = new Set(
      (attendance as unknown as Array<{ studentId: string }>).map((a) => a.studentId),
    );
    return {
      total,
      c8: byClass("8"),
      c9: byClass("9"),
      c10: byClass("10"),
      presentToday: uniquePresent.size,
    };
  }, [students, attendance]);

  const classData = [
    { name: "Class 8", count: stats.c8 },
    { name: "Class 9", count: stats.c9 },
    { name: "Class 10", count: stats.c10 },
  ];

  const genderData = [
    { name: "Boys", value: students.filter((s) => s.gender === "male").length },
    { name: "Girls", value: students.filter((s) => s.gender === "female").length },
  ];
  const COLORS = ["hsl(217 91% 60%)", "hsl(330 81% 60%)"];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-primary p-6 text-primary-foreground shadow-elegant">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Welcome back</h1>
        <p className="mt-1 text-sm opacity-90">
          Real-time overview of students and today's attendance at GHS Kotabagi.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {isLoading && students.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[88px] rounded-xl" />
          ))
        ) : (
          <>
            <StatCard label="Total Students" value={stats.total} Icon={Users} />
            <StatCard label="Class 8" value={stats.c8} Icon={GraduationCap} />
            <StatCard label="Class 9" value={stats.c9} Icon={GraduationCap} />
            <StatCard label="Class 10" value={stats.c10} Icon={GraduationCap} />
          </>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" /> Today's Attendance
          </CardTitle>
          <span className="text-sm text-muted-foreground">
            {stats.presentToday} present
          </span>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(["8", "9", "10"] as const).map((cls) => {
            const present = new Set(
              (attendance as unknown as Array<{ studentId: string; class: string }>)
                .filter((a) => a.class === cls)
                .map((a) => a.studentId),
            ).size;
            const total = students.filter((s) => s.standard === cls).length;
            return (
              <Link
                key={cls}
                to="/attendance/$classId"
                params={{ classId: cls }}
                className="group rounded-xl border border-border/60 bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elegant"
              >
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Class {cls}</div>
                <div className="mt-1 text-2xl font-bold tracking-tight">
                  {present}<span className="text-base font-normal text-muted-foreground">/{total}</span>
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary transition-transform group-hover:translate-x-0.5">
                  Open report →
                </div>
              </Link>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Class Distribution</CardTitle>
          </CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classData}>
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(217 91% 60%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Gender Split
            </CardTitle>
          </CardHeader>
          <CardContent style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={genderData}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={80}
                  label
                >
                  {genderData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  Icon,
}: {
  label: string;
  value: number;
  Icon: any;
}) {
  return (
    <Card className="group overflow-hidden border-border/60 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-elegant">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-xl bg-gradient-primary p-2.5 text-primary-foreground shadow-soft transition-transform group-hover:scale-110">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="text-2xl font-bold tracking-tight">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
