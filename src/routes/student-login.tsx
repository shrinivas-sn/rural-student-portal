import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useStudentAuth } from "@/contexts/student-auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap, LogIn, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/student-login")({
  component: StudentLoginPage,
});

function StudentLoginPage() {
  const navigate = useNavigate();
  const { login, isLoggedIn } = useStudentAuth();
  const [classId, setClassId] = useState<"8" | "9" | "10">("8");
  const [rollNumber, setRollNumber] = useState("");
  const [dob, setDob] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (isLoggedIn) navigate({ to: "/student" });
  }, [isLoggedIn, navigate]);

  const handleLogin = async () => {
    setError("");
    if (!rollNumber.trim() || !dob) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      await login(classId, rollNumber.trim(), dob);
      navigate({ to: "/student" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background to-muted/40 px-4 py-8">
      {/* School logo & name */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <GraduationCap className="h-8 w-8" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            GHS Kotabagi
          </h1>
          <p className="text-sm text-muted-foreground">Student &amp; Parent Portal</p>
        </div>
      </div>

      {/* Login card */}
      <Card className="w-full max-w-sm border-border/60 shadow-xl">
        <CardContent className="space-y-5 p-6">
          <div>
            <h2 className="text-lg font-semibold">Student Sign In</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Enter your class, roll number, and date of birth.
            </p>
          </div>

          {/* Class selection */}
          <div>
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Your Class
            </label>
            <div className="flex gap-2">
              {(["8", "9", "10"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setClassId(c)}
                  className={cn(
                    "flex-1 rounded-xl border py-2.5 text-sm font-semibold transition-all",
                    classId === c
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  Class {c}
                </button>
              ))}
            </div>
          </div>

          {/* Roll number */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Roll Number
            </label>
            <Input
              placeholder="e.g. 01, 15, 30"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              className="rounded-xl"
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>

          {/* Date of birth */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Date of Birth
            </label>
            <Input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="rounded-xl"
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
          </div>

          {/* Error message */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[12px] text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit button */}
          <Button
            onClick={handleLogin}
            disabled={loading}
            className="w-full rounded-xl gap-2"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Checking..." : "View My Portal"}
          </Button>

          {/* Staff login link */}
          <p className="text-center text-[11px] text-muted-foreground">
            Are you a teacher or principal?{" "}
            <a href="/" className="text-primary underline-offset-4 hover:underline">
              Staff Login →
            </a>
          </p>
        </CardContent>
      </Card>

      <p className="mt-8 text-center text-[11px] text-muted-foreground">
        GHS Kotabagi — Powered by the Student Portal
      </p>
    </div>
  );
}
