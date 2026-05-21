import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  useStudentById,
  useStudents,
  useSaveStudent,
  useDeleteStudent,
} from "@/hooks/use-students";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { uploadFileToCloudinary, compressImage, toDownloadUrl } from "@/lib/cloudinary";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Save,
  ScanFace,
  Download as DownloadIcon,
  FileText,
  ChevronLeft,
  Camera,
} from "lucide-react";
import type { CustomField, Student, StudentDocument } from "@/lib/types";
import { FaceScanDialog } from "@/components/students/face-scan-dialog";
import { cn } from "@/lib/utils";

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
          {/* Form card */}
          <Card className="border-border/60 shadow-card">
            <CardHeader className="pb-4 border-b border-border/60">
              <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
                {/* Avatar */}
                <div className="relative shrink-0">
                  <Avatar className="h-16 w-16 rounded-2xl ring-2 ring-border">
                    <AvatarImage src={s.profilePicUrl} className="object-cover" />
                    <AvatarFallback className="rounded-2xl bg-primary/10 text-primary text-xl font-bold">
                      {s.name?.[0] ?? "?"}
                    </AvatarFallback>
                  </Avatar>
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
              {/* Core fields */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Full Name">
                  <Input
                    value={s.name ?? ""}
                    onChange={(e) => update({ name: e.target.value })}
                    className="rounded-xl"
                    placeholder="Student's full name"
                  />
                </Field>
                <Field label="Roll Number">
                  <Input
                    value={s.rollNumber ?? ""}
                    onChange={(e) => update({ rollNumber: e.target.value })}
                    className="rounded-xl"
                    placeholder="e.g. 15"
                  />
                </Field>
                <Field label="Date of Birth">
                  <Input
                    type="date"
                    value={s.dob ?? ""}
                    onChange={(e) => update({ dob: e.target.value })}
                    className="rounded-xl"
                  />
                </Field>
                <Field label="Class">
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
                </Field>
                <Field label="Gender">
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
                </Field>
                <Field label="Father's Name">
                  <Input
                    value={s.fatherName ?? ""}
                    onChange={(e) => update({ fatherName: e.target.value })}
                    className="rounded-xl"
                    placeholder="Father's full name"
                  />
                </Field>
                <Field label="Mother's Name">
                  <Input
                    value={s.motherName ?? ""}
                    onChange={(e) => update({ motherName: e.target.value })}
                    className="rounded-xl"
                    placeholder="Mother's full name"
                  />
                </Field>
                <Field label="Address" className="md:col-span-2">
                  <Textarea
                    value={s.address ?? ""}
                    onChange={(e) => update({ address: e.target.value })}
                    className="rounded-xl resize-none"
                    rows={2}
                    placeholder="Home address"
                  />
                </Field>
              </div>

              <CustomFieldsSection
                fields={s.customFields ?? []}
                disabled={false}
                onChange={(customFields) => update({ customFields })}
              />

              <DocumentsSection
                docs={s.documents ?? []}
                disabled={false}
                onAdd={handleDocUpload}
                onRemove={(id) =>
                  update({
                    documents: (s.documents ?? []).filter((d) => d.id !== id),
                  })
                }
              />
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
              <Button
                className="w-full rounded-xl"
                onClick={handleSave}
                disabled={save.isPending}
              >
                <Save className="mr-2 h-4 w-4" />
                {save.isPending ? "Saving..." : "Save Changes"}
              </Button>
              <FaceScanButton
                disabled={!s.profilePicUrl}
                imageUrl={s.profilePicUrl}
                onDescriptor={(d) => update({ faceDescriptor: d })}
              />
              {!isNew && <DeleteButton onConfirm={handleDelete} disabled={false} />}
            </CardContent>
          </Card>

          {/* Student summary card */}
          {!isNew && (
            <Card className="border-border/60 shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Student Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Class</span>
                  <span className="font-semibold">{s.standard}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gender</span>
                  <span className="font-semibold capitalize">{s.gender}</span>
                </div>
                {s.rollNumber && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Roll No.</span>
                    <span className="font-semibold">{s.rollNumber}</span>
                  </div>
                )}
                {s.dob && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Date of Birth</span>
                    <span className="font-semibold">{s.dob}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Documents</span>
                  <span className="font-semibold">
                    {s.documents?.length ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Face ID</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      s.faceDescriptor
                        ? "bg-success/10 text-success"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "status-dot",
                        s.faceDescriptor
                          ? "status-dot-success"
                          : "status-dot-muted",
                      )}
                    />
                    {s.faceDescriptor ? "Registered" : "Not set"}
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

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </Label>
      {children}
    </div>
  );
}

function CustomFieldsSection({
  fields,
  onChange,
  disabled,
}: {
  fields: CustomField[];
  onChange: (f: CustomField[]) => void;
  disabled: boolean;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Custom Fields
        </Label>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onChange([...fields, { name: "", value: "" }])}
          className="h-7 rounded-lg text-xs"
        >
          <Plus className="mr-1 h-3 w-3" />
          Add Field
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, i) => (
          <div key={i} className="flex gap-2">
            <Input
              placeholder="Field name"
              value={f.name}
              className="rounded-xl"
              onChange={(e) => {
                const next = [...fields];
                next[i] = { ...f, name: e.target.value };
                onChange(next);
              }}
            />
            <Input
              placeholder="Value"
              value={f.value}
              className="rounded-xl"
              onChange={(e) => {
                const next = [...fields];
                next[i] = { ...f, value: e.target.value };
                onChange(next);
              }}
            />
            <Button
              variant="ghost"
              size="icon"
              disabled={disabled}
              onClick={() => onChange(fields.filter((_, j) => j !== i))}
              className="shrink-0 rounded-xl"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
        {fields.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No custom fields yet. Click "Add Field" to add extra info.
          </p>
        )}
      </div>
    </div>
  );
}

function DocumentsSection({
  docs,
  disabled,
  onAdd,
  onRemove,
}: {
  docs: StudentDocument[];
  disabled: boolean;
  onAdd: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (id: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Documents
        </Label>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => ref.current?.click()}
          className="h-7 rounded-lg text-xs"
        >
          <Plus className="mr-1 h-3 w-3" />
          Upload
        </Button>
        <input
          ref={ref}
          type="file"
          className="hidden"
          onChange={(e) => {
            onAdd(e);
            if (ref.current) ref.current.value = "";
          }}
        />
      </div>
      <div className="space-y-2">
        {docs.map((d) => (
          <div
            key={d.id}
            className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/30 p-2.5 text-sm"
          >
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="flex-1 truncate text-sm">{d.name}</span>
            <a
              href={toDownloadUrl(d.url)}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:text-primary/80 transition-colors"
            >
              <DownloadIcon className="h-4 w-4" />
            </a>
            <Button
              variant="ghost"
              size="icon"
              disabled={disabled}
              onClick={() => onRemove(d.id)}
              className="h-6 w-6 rounded-lg"
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        ))}
        {docs.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No documents uploaded yet.
          </p>
        )}
      </div>
    </div>
  );
}

function FaceScanButton({
  onDescriptor,
}: {
  disabled?: boolean;
  imageUrl?: string;
  onDescriptor: (d: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        className="w-full rounded-xl"
        onClick={() => setOpen(true)}
      >
        <ScanFace className="mr-2 h-4 w-4" />
        Scan Face
      </Button>
      <FaceScanDialog open={open} onOpenChange={setOpen} onCaptured={onDescriptor} />
    </>
  );
}

function DeleteButton({
  onConfirm,
  disabled,
}: {
  onConfirm: () => void;
  disabled: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className="w-full rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete Student
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this student?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove the student's record. You can undo
            within 5 seconds using the toast notification.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
