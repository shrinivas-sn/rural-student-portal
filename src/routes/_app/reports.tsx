import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { FileBarChart, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_app/reports")({
  component: ReportsLanding,
});

const classes = [
  { id: "8", label: "Class 8", desc: "View daily attendance for Class 8" },
  { id: "9", label: "Class 9", desc: "View daily attendance for Class 9" },
  { id: "10", label: "Class 10", desc: "View daily attendance for Class 10" },
] as const;

function ReportsLanding() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          Attendance Reports
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Pick a class to view daily attendance and download a PDF report.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((c, idx) => (
          <Link
            key={c.id}
            to="/attendance/$classId"
            params={{ classId: c.id }}
            className="group block"
          >
            <Card className="border-border/60 shadow-card transition-all group-hover:border-primary/30 group-hover:shadow-elegant">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div
                    className={[
                      "flex h-10 w-10 items-center justify-center rounded-xl text-white text-sm font-bold",
                      idx === 0
                        ? "bg-blue-500"
                        : idx === 1
                          ? "bg-violet-500"
                          : "bg-emerald-500",
                    ].join(" ")}
                  >
                    {c.id}
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform group-hover:translate-x-0.5 group-hover:bg-primary/15">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Report
                  </div>
                  <div className="mt-0.5 text-lg font-bold">{c.label}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{c.desc}</div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
