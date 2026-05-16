import { createFileRoute, Link } from "@tanstack/react-router";
import { useStudents } from "@/hooks/use-students";
import { Card, CardContent } from "@/components/ui/card";
import { Users, User } from "lucide-react";

export const Route = createFileRoute("/_app/class/$classId")({
  component: ClassView,
});

function ClassView() {
  const { classId } = Route.useParams();
  const { data: students = [] } = useStudents();
  const inClass = students.filter((s) => s.standard === classId);
  const boys = inClass.filter((s) => s.gender === "male").length;
  const girls = inClass.filter((s) => s.gender === "female").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Class {classId}</h1>
        <p className="text-sm text-muted-foreground">{inClass.length} students total</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/students/$classId/$gender"
          params={{ classId, gender: "male" }}
        >
          <Card className="transition hover:border-primary hover:shadow-lg">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-full bg-blue-500/10 p-4">
                <User className="h-8 w-8 text-blue-500" />
              </div>
              <div>
                <div className="text-lg font-semibold">Boys</div>
                <div className="text-3xl font-bold">{boys}</div>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link
          to="/students/$classId/$gender"
          params={{ classId, gender: "female" }}
        >
          <Card className="transition hover:border-primary hover:shadow-lg">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-full bg-pink-500/10 p-4">
                <Users className="h-8 w-8 text-pink-500" />
              </div>
              <div>
                <div className="text-lg font-semibold">Girls</div>
                <div className="text-3xl font-bold">{girls}</div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
