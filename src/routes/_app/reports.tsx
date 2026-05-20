import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { FileBarChart, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_app/reports")({
  component: ReportsLanding,
});

const classes = [
  { id: "8", label: "Class 8" },
  { id: "9", label: "Class 9" },
  { id: "10", label: "Class 10" },
] as const;

function ReportsLanding() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-primary p-6 text-primary-foreground shadow-elegant">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-2.5 backdrop-blur-sm">
            <FileBarChart className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Attendance Reports</h1>
            <p className="text-sm opacity-90">
              Pick a class to view daily attendance and download a PDF report.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {classes.map((c) => (
          <Link
            key={c.id}
            to="/attendance/$classId"
            params={{ classId: c.id }}
            className="group"
          >
            <Card className="border-border/60 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elegant">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Report
                  </div>
                  <div className="mt-1 text-xl font-semibold tracking-tight">
                    {c.label}
                  </div>
                </div>
                <div className="rounded-full bg-primary/10 p-2.5 text-primary transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
