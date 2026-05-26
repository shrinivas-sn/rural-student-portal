import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  useClassAssignments,
  useSaveClassAssignment,
  type ClassId,
  type ClassAssignment,
} from "@/hooks/use-class-assignments";
import { useStaffRoles } from "@/hooks/use-staff-roles";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ShieldAlert, Users, Save, GraduationCap } from "lucide-react";

export const Route = createFileRoute("/_app/class-assignments")({
  component: ClassAssignmentsPage,
});

const CLASSES: ClassId[] = ["8", "9", "10"];

function ClassAssignmentsPage() {
  const { role } = useAuth();
  const { data: assignments = [], isLoading } = useClassAssignments();
  const { data: staff = [] } = useStaffRoles();
  const save = useSaveClassAssignment();

  // Local edit state — one entry per class
  const [drafts, setDrafts] = useState<Record<ClassId, Partial<ClassAssignment>>>({
    "8": {},
    "9": {},
    "10": {},
  });

  // ── Access guard: admin only ──────────────────────────────────────────────
  if (role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center mt-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
          <ShieldAlert className="h-7 w-7 text-destructive" />
        </div>
        <h3 className="text-base font-semibold">Access Restricted</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the Principal (Admin) can manage class teacher assignments.
        </p>
      </div>
    );
  }

  // Merge saved data with local draft for display
  const getAssignment = (cls: ClassId): ClassAssignment => {
    const saved = assignments.find((a) => a.class === cls) ?? {
      class: cls,
      mainTeacherEmail: "",
      mainTeacherName: "",
      substituteEmail: "",
      substituteName: "",
    };
    const draft = drafts[cls];
    return { ...saved, ...draft };
  };

  const updateDraft = (cls: ClassId, patch: Partial<ClassAssignment>) => {
    setDrafts((prev) => ({ ...prev, [cls]: { ...prev[cls], ...patch } }));
  };

  const handleSave = async (cls: ClassId) => {
    const assignment = getAssignment(cls);
    if (!assignment.mainTeacherEmail) {
      toast.error("Please assign a Main Teacher for Class " + cls);
      return;
    }
    try {
      await save.mutateAsync(assignment);
      // Clear draft after save
      setDrafts((prev) => ({ ...prev, [cls]: {} }));
      toast.success(`Class ${cls} assignment saved.`);
    } catch {
      toast.error("Failed to save assignment.");
    }
  };

  // Only teachers in staff_roles shown in dropdowns
  const teacherOptions = staff.filter((s) => s.role === "teacher" || s.role === "admin");
  const UNASSIGNED = "__none__";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class Teacher Assignments"
        subtitle="Assign a Main Teacher and a Substitute Teacher to each class. Teachers will only see their assigned class when they log in."
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          Loading assignments…
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {CLASSES.map((cls) => {
            const a = getAssignment(cls);
            return (
              <Card key={cls} className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    Class {cls}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Main Teacher */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Main Teacher
                    </label>
                    <Select
                      value={a.mainTeacherEmail || UNASSIGNED}
                      onValueChange={(val) => {
                        if (val === UNASSIGNED) {
                          updateDraft(cls, { mainTeacherEmail: "", mainTeacherName: "" });
                          return;
                        }
                        const member = teacherOptions.find((t) => t.email === val);
                        updateDraft(cls, {
                          mainTeacherEmail: member?.email ?? "",
                          mainTeacherName: member?.name ?? "",
                        });
                      }}
                    >
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Select main teacher…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>— Unassigned —</SelectItem>
                        {teacherOptions.map((t) => (
                          <SelectItem key={t.email} value={t.email}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {a.mainTeacherEmail && (
                      <p className="text-xs text-muted-foreground truncate">{a.mainTeacherEmail}</p>
                    )}
                  </div>

                  {/* Substitute Teacher */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Substitute Teacher
                    </label>
                    <Select
                      value={a.substituteEmail || UNASSIGNED}
                      onValueChange={(val) => {
                        if (val === UNASSIGNED) {
                          updateDraft(cls, { substituteEmail: "", substituteName: "" });
                          return;
                        }
                        const member = teacherOptions.find((t) => t.email === val);
                        updateDraft(cls, {
                          substituteEmail: member?.email ?? "",
                          substituteName: member?.name ?? "",
                        });
                      }}
                    >
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="Select substitute…" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>— Unassigned —</SelectItem>
                        {teacherOptions.map((t) => (
                          <SelectItem key={t.email} value={t.email}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {a.substituteEmail && (
                      <p className="text-xs text-muted-foreground truncate">{a.substituteEmail}</p>
                    )}
                  </div>

                  <Button
                    className="w-full rounded-xl"
                    onClick={() => handleSave(cls)}
                    disabled={save.isPending}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    Save Class {cls}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
