import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  useStudentById,
  useStudents,
  useSaveStudent,
  useDeleteStudent,
} from "@/hooks/use-students";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { formatIndianDate } from "@/lib/date-format";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { uploadFileToCloudinary, compressImage } from "@/lib/cloudinary";
import { toast } from "sonner";
import { Save, ChevronLeft, Camera, FileDown, Edit, X } from "lucide-react";
import type { Student, StudentDocument } from "@/lib/types";
import { cn } from "@/lib/utils";
import { generateStudentProfilePdf } from "@/lib/pdf-student";
import { ShareAttendanceModal } from "@/components/student/share-attendance-modal";

/* ── Extracted shared components ── */
import { FormField } from "@/components/common/form-field";
import { StatusBadge } from "@/components/common/status-badge";
import { CustomFieldsSection } from "@/components/students/custom-fields-section";
import { DocumentsSection } from "@/components/students/documents-section";
import { FaceScanButton } from "@/components/students/face-scan-button";
import { DeleteButton } from "@/components/students/delete-button";
import { AttendanceHistory } from "@/components/students/attendance-history";

type NewSearch = { class?: string; gender?: string };

export const Route = createFileRoute("/_app/student/$studentId")({
  validateSearch: (s: Record<string, unknown>): NewSearch => ({
    class: typeof s.class === "string" ? s.class : undefined,
    gender: typeof s.gender === "string" ? s.gender : undefined,
  }),
  component: StudentProfile,
});

function StudentProfile() {
  const { studentId } = Route.useParams();
  const search = Route.useSearch();
  const isNew = studentId === "new";
  const navigate = useNavigate();
  const original = useStudentById(isNew ? null : studentId);
  const { data: allStudents = [] } = useStudents();
  const { role } = useAuth();
  const [isEditing, setIsEditing] = useState(isNew);

  const save = useSaveStudent();
  const remove = useDeleteStudent();
  const [s, setS] = useState<Partial<Student> | null>(
    isNew
      ? {
          name: "",
          rollNumber: "",
          standard: (search.class as Student["standard"]) ?? "8",
          gender: (search.gender as Student["gender"]) ?? "male",
          customFields: [],
          documents: [],
        }
      : null,
  );

  useEffect(() => {
    if (!isNew && original) setS(original);
  }, [original, isNew]);

  // Loading skeleton
  if (!s) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="border-border/60 shadow-card">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-20 w-20 rounded-2xl" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-48 rounded" />
                    <Skeleton className="h-3.5 w-28 rounded" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 rounded-xl" />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  const update = (patch: Partial<Student>) => setS((cur) => ({ ...cur!, ...patch }));

  // ── Dirty state check ────────────────────────────────────────────────────────
  // For new students: always allow saving (everything is a new change).
  // For existing students: only enable Save if something has actually changed.
  const hasChanges = isNew || JSON.stringify(s) !== JSON.stringify(original);
  // ── End dirty state check ────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!s.name?.trim()) {
      toast.error("Name is required.");
      return;
    }
    const roll = s.rollNumber?.trim();
    if (roll) {
      const clash = allStudents.find(
        (other) =>
          other.id !== studentId &&
          other.standard === s.standard &&
          (other.rollNumber ?? "").trim() === roll,
      );
      if (clash) {
        toast.error(
          `Roll number ${roll} already used by ${clash.name} in Class ${s.standard}.`,
        );
        return;
      }
    }

    try {
      const newId = await save.mutateAsync({
        id: isNew ? null : studentId,
        data: s,
      });
      toast.success("Saved.");
      setIsEditing(false);
      if (isNew) {
        navigate({
          to: "/student/$studentId",
          params: { studentId: newId },
          replace: true,
        });
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleDelete = async () => {
    const snapshot = { ...(s as Student) };
    try {
      await remove.mutateAsync(studentId);
      toast.success("Student deleted.", {
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              const { id: _omit, ...rest } = snapshot as any;
              await save.mutateAsync({ id: null, data: rest });
              toast.success("Restored.");
            } catch (err) {
              toast.error((err as Error).message);
            }
          },
        },
      });
      navigate({ to: "/class/$classId", params: { classId: s.standard ?? "8" } });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleProfilePic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const compressed = await compressImage(f);
      const url = await uploadFileToCloudinary(compressed);
      if (url) {
        update({ profilePicUrl: url });
        toast.success("Photo uploaded. Don't forget to save.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const url = await uploadFileToCloudinary(f);
      if (url) {
        const doc: StudentDocument = {
          id: crypto.randomUUID(),
          name: f.name,
          url,
          type: f.type,
        };
        update({ documents: [...(s.documents ?? []), doc] });
        toast.success("Document uploaded.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 text-muted-foreground hover:text-foreground"
      >
        <Link
          to="/students/$classId/$gender"
          params={{
            classId: s.standard ?? "8",
            gender: s.gender ?? "male",
          }}
        >
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to list
        </Link>
      </Button>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* ── Left: Main form (2/3 width) ── */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="border-border/60 shadow-card overflow-hidden">
            <CardHeader className={cn(
              "pb-4 border-b border-border/60",
              !isEditing && (s.gender === "male"
                ? "bg-gradient-to-r from-blue-500/5 to-cyan-500/5 dark:from-blue-500/10 dark:to-cyan-500/10"
                : "bg-gradient-to-r from-pink-500/5 to-purple-500/5 dark:from-pink-500/10 dark:to-purple-500/10")
            )}>
              <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
                {/* Avatar */}
                <div className="relative shrink-0">
                  <Avatar className="h-16 w-16 rounded-2xl ring-2 ring-border">
                    <AvatarImage src={s.profilePicUrl} className="object-cover" />
                    <AvatarFallback className="rounded-2xl bg-primary/10 text-primary text-xl font-bold">
                      {s.name?.[0] ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <label
                      htmlFor="profile-pic-input"
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft transition-transform hover:scale-110"
                      title="Upload photo"
                    >
                      <Camera className="h-3 w-3" />
                      <input
                        id="profile-pic-input"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleProfilePic}
                      />
                    </label>
                  )}
                </div>

                {/* Name + class info */}
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate text-lg">
                    {s.name || "New Student"}
                  </CardTitle>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="rounded-lg text-xs">
                      Class {s.standard}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-lg text-xs capitalize",
                        s.gender === "male"
                          ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                          : "border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-900 dark:bg-pink-950/40 dark:text-pink-300",
                      )}
                    >
                      {s.gender}
                    </Badge>
                    {s.rollNumber && (
                      <span className="text-xs text-muted-foreground">
                        Roll #{s.rollNumber}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 p-6">
              {!isEditing ? (
                /* ── View Mode: Beautiful grid of cards/details ── */
                <div className="space-y-6">
                  {/* Grid for Personal and Academic details */}
                  <div>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Personal & Academic Details
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Full Name</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">{s.name || "—"}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Roll Number</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">{s.rollNumber || "—"}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Date of Birth</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">
                          {s.dob ? formatIndianDate(s.dob) : "—"}
                        </span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Class</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">Class {s.standard}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Gender</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm capitalize">{s.gender}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Face ID Status</span>
                        <div className="mt-1 flex items-center">
                          <StatusBadge
                            status={s.faceDescriptor ? "present" : "muted"}
                            label={s.faceDescriptor ? "Registered" : "Not set"}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Grid for Family & Contact details */}
                  <div className="border-t border-border/60 pt-5">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Family & Contact Information
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Father's Name</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">{s.fatherName || "—"}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Mother's Name</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">{s.motherName || "—"}</span>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Parent Phone</span>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-semibold text-foreground text-sm">{s.parentPhone || "—"}</span>
                          {s.parentPhone && (
                            <a
                              href={`https://wa.me/91${s.parentPhone}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-[10px] font-semibold text-green-600 hover:bg-green-500/20 dark:text-green-400"
                              title="Message via WhatsApp"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border/50 bg-muted/20 p-4 md:col-span-3">
                        <span className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Address</span>
                        <span className="mt-1 block font-semibold text-foreground text-sm">{s.address || "—"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ── Edit Mode: Render normal inputs ── */
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <FormField label="Full Name">
                      <Input
                        value={s.name ?? ""}
                        onChange={(e) => update({ name: e.target.value })}
                        className="rounded-xl"
                        placeholder="Student's full name"
                      />
                    </FormField>
                    <FormField label="Roll Number">
                      <Input
                        value={s.rollNumber ?? ""}
                        onChange={(e) => update({ rollNumber: e.target.value })}
                        className="rounded-xl"
                        placeholder="e.g. 15"
                      />
                    </FormField>
                    <FormField label="Date of Birth">
                      <Input
                        type="date"
                        value={s.dob ?? ""}
                        onChange={(e) => update({ dob: e.target.value })}
                        className="rounded-xl"
                      />
                    </FormField>
                    <FormField label="Class">
                      <Select
                        value={s.standard}
                        onValueChange={(v) =>
                          update({ standard: v as Student["standard"] })
                        }
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="8">Class 8</SelectItem>
                          <SelectItem value="9">Class 9</SelectItem>
                          <SelectItem value="10">Class 10</SelectItem>
                          <SelectItem value="graduated">Graduated</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField label="Gender">
                      <Select
                        value={s.gender}
                        onValueChange={(v) =>
                          update({ gender: v as Student["gender"] })
                        }
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField label="Father's Name">
                      <Input
                        value={s.fatherName ?? ""}
                        onChange={(e) => update({ fatherName: e.target.value })}
                        className="rounded-xl"
                        placeholder="Father's full name"
                      />
                    </FormField>
                    <FormField label="Mother's Name">
                      <Input
                        value={s.motherName ?? ""}
                        onChange={(e) => update({ motherName: e.target.value })}
                        className="rounded-xl"
                        placeholder="Mother's full name"
                      />
                    </FormField>
                    <FormField label="Parent Phone (WhatsApp)">
                      <Input
                        value={s.parentPhone ?? ""}
                        onChange={(e) => update({ parentPhone: e.target.value })}
                        className="rounded-xl"
                        placeholder="e.g. 9876543210"
                        type="tel"
                        maxLength={10}
                      />
                    </FormField>
                    <FormField label="Address" className="md:col-span-2">
                      <Textarea
                        value={s.address ?? ""}
                        onChange={(e) => update({ address: e.target.value })}
                        className="rounded-xl resize-none"
                        rows={2}
                        placeholder="Home address"
                      />
                    </FormField>
                  </div>
                </div>
              )}

              <CustomFieldsSection
                fields={s.customFields ?? []}
                disabled={!isEditing}
                onChange={(customFields) => update({ customFields })}
              />

              <DocumentsSection
                docs={s.documents ?? []}
                disabled={!isEditing}
                onAdd={handleDocUpload}
                onRemove={(id) =>
                  update({
                    documents: (s.documents ?? []).filter((d) => d.id !== id),
                  })
                }
              />

              {/* ── Attendance History ── only for existing students */}
              {!isNew && (
                <div className="border-t border-border/60 pt-5">
                  <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    Attendance History
                  </h3>
                  <AttendanceHistory studentId={studentId} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right: Quick actions + info ── */}
        <div className="space-y-4">
          {/* Action buttons card */}
          <Card className="border-border/60 shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {isEditing ? (
                <>
                  <Button
                    className="w-full rounded-xl"
                    onClick={handleSave}
                    disabled={save.isPending || !hasChanges}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {save.isPending ? "Saving..." : isNew ? "Create Profile" : "Save Changes"}
                  </Button>
                  {!isNew ? (
                    <Button
                      variant="ghost"
                      className="w-full rounded-xl"
                      onClick={() => {
                        setIsEditing(false);
                        if (original) setS(original);
                      }}
                    >
                      <X className="mr-2 h-4 w-4" />
                      Cancel Edit
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      className="w-full rounded-xl"
                      asChild
                    >
                      <Link
                        to="/students/$classId/$gender"
                        params={{
                          classId: s.standard ?? "8",
                          gender: s.gender ?? "male",
                        }}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </Link>
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  className="w-full rounded-xl"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Profile
                </Button>
              )}
              <FaceScanButton
                disabled={!s.profilePicUrl}
                imageUrl={s.profilePicUrl}
                onDescriptor={(d) => {
                  update({ faceDescriptor: d });
                  setIsEditing(true);
                  toast.info("Face details captured. Click 'Save Changes' to update student record.");
                }}
              />
              {/* Face scan required warning */}
              {(!s.faceDescriptor || s.faceDescriptor.length === 0) && (
                <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 px-1">
                  ⚠️ Face scan pending. Required for AI face attendance.
                </p>
              )}
              {!isNew && (
                <Button
                  variant="outline"
                  className="w-full rounded-xl"
                  onClick={() => generateStudentProfilePdf(s as Student)}
                >
                  <FileDown className="mr-2 h-4 w-4" />
                  Download Profile PDF
                </Button>
              )}
              {/* Share Attendance Card — sends current month summary to parent via WhatsApp */}
              {!isNew && s.id && (
                <ShareAttendanceModal
                  studentId={s.id}
                  studentName={s.name ?? ""}
                  studentClass={s.standard ?? "8"}
                  rollNumber={s.rollNumber}
                  parentPhone={s.parentPhone}
                />
              )}
              {/* Delete Student — Admin only */}
              {!isNew && role === "admin" && <DeleteButton onConfirm={handleDelete} disabled={false} />}
            </CardContent>
          </Card>

          {/* Student summary card (only visible during editing to keep info handy) */}
          {!isNew && isEditing && (
            <Card className="border-border/60 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Original Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Class</span>
                  <span className="font-semibold">{original?.standard}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gender</span>
                  <span className="font-semibold capitalize">{original?.gender}</span>
                </div>
                {original?.rollNumber && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Roll No.</span>
                    <span className="font-semibold">{original?.rollNumber}</span>
                  </div>
                )}
                {original?.dob && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Date of Birth</span>
                    <span className="font-semibold">{formatIndianDate(original?.dob)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Documents</span>
                  <span className="font-semibold">
                    {original?.documents?.length ?? 0}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
