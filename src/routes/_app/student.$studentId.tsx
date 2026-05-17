import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  useStudentById,
  useSaveStudent,
  useDeleteStudent,
} from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { uploadFileToCloudinary, compressImage, toDownloadUrl } from "@/lib/cloudinary";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Save,
  ScanFace,
  Download as DownloadIcon,
  FileText,
} from "lucide-react";
import type { CustomField, Student, StudentDocument } from "@/lib/types";
import { getFaceApi } from "@/lib/face-api";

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
  const { isDemoMode } = useAuth();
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

  if (!s) {
    return <div className="text-sm text-muted-foreground">Loading student...</div>;
  }

  const update = (patch: Partial<Student>) => setS((cur) => ({ ...cur!, ...patch }));

  const handleSave = async () => {
    if (!s.name?.trim()) {
      toast.error("Name is required.");
      return;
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
    try {
      await remove.mutateAsync(studentId);
      toast.success("Student deleted.");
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
    <div className="space-y-4">
      <Link
        to="/students/$classId/$gender"
        params={{
          classId: s.standard ?? "8",
          gender: s.gender ?? "male",
        }}
        className="text-xs text-muted-foreground hover:underline"
      >
        ← Back to list
      </Link>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={s.profilePicUrl} />
            <AvatarFallback className="text-2xl">{s.name?.[0] ?? "?"}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle>{s.name}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Class {s.standard} · {s.gender}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <FaceScanButton
              disabled={isDemoMode || !s.profilePicUrl}
              imageUrl={s.profilePicUrl}
              onDescriptor={(d) => update({ faceDescriptor: d })}
            />
            <Button onClick={handleSave} disabled={isDemoMode || save.isPending}>
              <Save className="mr-1 h-4 w-4" /> Save
            </Button>
            <DeleteButton onConfirm={handleDelete} disabled={isDemoMode} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Profile Picture</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={handleProfilePic}
              disabled={isDemoMode}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Name">
              <Input
                value={s.name ?? ""}
                onChange={(e) => update({ name: e.target.value })}
              />
            </Field>
            <Field label="Roll Number">
              <Input
                value={s.rollNumber ?? ""}
                onChange={(e) => update({ rollNumber: e.target.value })}
              />
            </Field>
            <Field label="Date of Birth">
              <Input
                type="date"
                value={s.dob ?? ""}
                onChange={(e) => update({ dob: e.target.value })}
              />
            </Field>
            <Field label="Class">
              <Select
                value={s.standard}
                onValueChange={(v) => update({ standard: v as Student["standard"] })}
              >
                <SelectTrigger>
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
                onValueChange={(v) => update({ gender: v as Student["gender"] })}
              >
                <SelectTrigger>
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
              />
            </Field>
            <Field label="Mother's Name">
              <Input
                value={s.motherName ?? ""}
                onChange={(e) => update({ motherName: e.target.value })}
              />
            </Field>
            <Field label="Address" className="md:col-span-2">
              <Textarea
                value={s.address ?? ""}
                onChange={(e) => update({ address: e.target.value })}
              />
            </Field>
          </div>

          <CustomFieldsSection
            fields={s.customFields ?? []}
            disabled={isDemoMode}
            onChange={(customFields) => update({ customFields })}
          />

          <DocumentsSection
            docs={s.documents ?? []}
            disabled={isDemoMode}
            onAdd={handleDocUpload}
            onRemove={(id) =>
              update({ documents: (s.documents ?? []).filter((d) => d.id !== id) })
            }
          />
        </CardContent>
      </Card>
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
      <Label className="mb-1 block text-xs">{label}</Label>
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
      <div className="mb-2 flex items-center justify-between">
        <Label>Custom Fields</Label>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => onChange([...fields, { name: "", value: "" }])}
        >
          <Plus className="mr-1 h-4 w-4" /> Add Field
        </Button>
      </div>
      <div className="space-y-2">
        {fields.map((f, i) => (
          <div key={i} className="flex gap-2">
            <Input
              placeholder="Field name"
              value={f.name}
              onChange={(e) => {
                const next = [...fields];
                next[i] = { ...f, name: e.target.value };
                onChange(next);
              }}
            />
            <Input
              placeholder="Value"
              value={f.value}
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
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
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
      <div className="mb-2 flex items-center justify-between">
        <Label>Documents</Label>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => ref.current?.click()}
        >
          <Plus className="mr-1 h-4 w-4" /> Upload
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
            className="flex items-center gap-2 rounded border p-2 text-sm"
          >
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="flex-1 truncate">{d.name}</span>
            <a
              href={toDownloadUrl(d.url)}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              <DownloadIcon className="h-4 w-4" />
            </a>
            <Button
              variant="ghost"
              size="icon"
              disabled={disabled}
              onClick={() => onRemove(d.id)}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ))}
        {docs.length === 0 && (
          <div className="text-xs text-muted-foreground">No documents.</div>
        )}
      </div>
    </div>
  );
}

function FaceScanButton({
  disabled,
  imageUrl,
  onDescriptor,
}: {
  disabled: boolean;
  imageUrl?: string;
  onDescriptor: (d: number[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      disabled={disabled || busy}
      onClick={async () => {
        if (!imageUrl) return toast.error("Upload a profile picture first.");
        setBusy(true);
        try {
          const faceapi = await getFaceApi();
          const img = await faceapi.fetchImage(imageUrl);
          const detection = await faceapi
            .detectSingleFace(img)
            .withFaceLandmarks()
            .withFaceDescriptor();
          if (!detection) throw new Error("No face detected.");
          onDescriptor(Array.from(detection.descriptor));
          toast.success("Face descriptor saved. Click Save.");
        } catch (e) {
          toast.error((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <ScanFace className="mr-1 h-4 w-4" /> {busy ? "Scanning..." : "Scan Face"}
    </Button>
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
        <Button variant="destructive" disabled={disabled}>
          <Trash2 className="mr-1 h-4 w-4" /> Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this student?</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
