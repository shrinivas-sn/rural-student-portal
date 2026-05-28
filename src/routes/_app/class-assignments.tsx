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
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/common/page-header";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ShieldAlert,
  GraduationCap,
  Save,
  Pencil,
  User,
  UserCheck,
  X,
} from "lucide-react";

export const Route = createFileRoute("/_app/class-assignments")({
  component: ClassAssignmentsPage,
});

const CLASSES: ClassId[] = ["8", "9", "10"];
const UNASSIGNED = "__none__";

function ClassAssignmentsPage() {
  const { role } = useAuth();
  const { data: assignments = [], isLoading } = useClassAssignments();
  const { data: staff = [] } = useStaffRoles();
  const save = useSaveClassAssignment();

  // Track which cards are in "edit mode"
  const [editing, setEditing] = useState<Record<ClassId, boolean>>({
    "8": false,
    "9": false,
    "10": false,
  });

  // Local drafts for editing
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

  const teacherOptions = staff; // all staff shown in dropdowns

  const getSaved = (cls: ClassId): ClassAssignment =>
    assignments.find((a) => a.class === cls) ?? {
      class: cls,
      mainTeacherEmail: "",
      mainTeacherName: "",
      substituteEmail: "",
      substituteName: "",
    };

  const getDraft = (cls: ClassId): ClassAssignment => {
    const saved = getSaved(cls);
    return { ...saved, ...drafts[cls] };
  };

  const startEdit = (cls: ClassId) => {
    setDrafts((prev) => ({ ...prev, [cls]: {} })); // reset draft to saved values
    setEditing((prev) => ({ ...prev, [cls]: true }));
  };

  const cancelEdit = (cls: ClassId) => {
    setDrafts((prev) => ({ ...prev, [cls]: {} }));
    setEditing((prev) => ({ ...prev, [cls]: false }));
  };

  const updateDraft = (cls: ClassId, patch: Partial<ClassAssignment>) => {
    setDrafts((prev) => ({ ...prev, [cls]: { ...prev[cls], ...patch } }));
  };

  const handleSave = async (cls: ClassId) => {
    const assignment = getDraft(cls);

    // Validate: main teacher must be set
    if (!assignment.mainTeacherEmail) {
      toast.error(`Please assign a Main Teacher for Class ${cls}.`);
      return;
    }

    // Validate: main teacher must not already be main teacher of another class
    const conflict = assignments.find(
      (a) =>
        a.class !== cls &&
        a.mainTeacherEmail === assignment.mainTeacherEmail,
    );
    if (conflict) {
      const conflictTeacher = assignment.mainTeacherName || assignment.mainTeacherEmail;
      toast.error(
        `${conflictTeacher} is already the Main Teacher for Class ${conflict.class}. A main teacher can only be assigned to one class.`,
      );
      return;
    }

    try {
      await save.mutateAsync(assignment);
      setDrafts((prev) => ({ ...prev, [cls]: {} }));
      setEditing((prev) => ({ ...prev, [cls]: false }));
      toast.success(`Class ${cls} teacher assignment saved.`);
    } catch {
      toast.error("Failed to save teacher assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assign Teachers to Classes"
        subtitle="Assign a Main Teacher (1 class only) and a Substitute Teacher (can cover multiple classes). Teachers will only see their assigned class on login."
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          Loading assignments…
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {CLASSES.map((cls) => {
            const saved = getSaved(cls);
            const draft = getDraft(cls);
            const isEditing = editing[cls];
            const isSaved = !!saved.mainTeacherEmail;

            return (
              <Card
                key={cls}
                className={`shadow-card transition-all ${isSaved ? "border-primary/20" : "border-dashed"}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                      <GraduationCap className="h-4 w-4 text-primary" />
                      Class {cls}
                    </CardTitle>
                    {isSaved && !isEditing && (
                      <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30">
                        Assigned
                      </Badge>
                    )}
                    {!isSaved && !isEditing && (
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        Unassigned
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* ── VIEW MODE ── */}
                  {!isEditing && (
                    <>
                      {/* Main Teacher display */}
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                          <User className="h-3 w-3" /> Main Teacher
                        </p>
                        {saved.mainTeacherName ? (
                          <div className="rounded-xl bg-primary/5 border border-primary/10 px-3 py-2">
                            <p className="text-sm font-medium">{saved.mainTeacherName}</p>
                            <p className="text-xs text-muted-foreground truncate">{saved.mainTeacherEmail}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground italic px-1">Not assigned</p>
                        )}
                      </div>

                      {/* Substitute Teacher display */}
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                          <UserCheck className="h-3 w-3" /> Substitute
                        </p>
                        {saved.substituteName ? (
                          <div className="rounded-xl bg-muted/50 border px-3 py-2">
                            <p className="text-sm font-medium">{saved.substituteName}</p>
                            <p className="text-xs text-muted-foreground truncate">{saved.substituteEmail}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground italic px-1">Not assigned</p>
                        )}
                      </div>

                      <Button
                        variant="outline"
                        className="w-full rounded-xl"
                        onClick={() => startEdit(cls)}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        {isSaved ? "Edit Teacher Assignment" : "Assign Teacher"}
                      </Button>
                    </>
                  )}

                  {/* ── EDIT MODE ── */}
                  {isEditing && (
                    <>
                      {/* Main Teacher dropdown */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                          <User className="h-3 w-3" /> Main Teacher
                        </label>
                        <Select
                          value={draft.mainTeacherEmail || UNASSIGNED}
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
                        <p className="text-xs text-muted-foreground px-1">One class only per main teacher.</p>
                      </div>

                      {/* Substitute Teacher dropdown */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                          <UserCheck className="h-3 w-3" /> Substitute Teacher
                        </label>
                        <Select
                          value={draft.substituteEmail || UNASSIGNED}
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
                        <p className="text-xs text-muted-foreground px-1">Can be assigned to multiple classes.</p>
                      </div>

                      {/* Save / Cancel buttons */}
                      <div className="flex gap-2 pt-1">
                        <Button
                          className="flex-1 rounded-xl"
                          onClick={() => handleSave(cls)}
                          disabled={save.isPending}
                        >
                          <Save className="mr-2 h-4 w-4" />
                          Save
                        </Button>
                        <Button
                          variant="outline"
                          className="rounded-xl px-3"
                          onClick={() => cancelEdit(cls)}
                          disabled={save.isPending}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
