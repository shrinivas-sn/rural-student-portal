import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/auth-context";
import {
  useSubstituteCoverage,
  useSaveSubstituteCoverage,
  useDeleteSubstituteCoverage,
} from "@/hooks/use-substitute-coverage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { toast } from "sonner";
import { Trash2, UserCheck } from "lucide-react";
import { formatIndianDate } from "@/lib/date-format";
import { FormField } from "@/components/common/form-field";

export const Route = createFileRoute("/_app/substitute")({
  component: SubstitutePage,
});

function SubstitutePage() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const thisMonth = format(new Date(), "yyyy-MM");
  const today = format(new Date(), "yyyy-MM-dd");

  const [date, setDate] = useState(today);
  const [cls, setCls] = useState<"8" | "9" | "10">("8");
  const [name, setName] = useState("");

  const { data: entries = [], isLoading } = useSubstituteCoverage(thisMonth);
  const save = useSaveSubstituteCoverage();
  const remove = useDeleteSubstituteCoverage();

  // Admin guard — redirect non-admins
  if (role !== "admin") {
    navigate({ to: "/" });
    return null;
  }

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Please enter the substitute teacher's name.");
      return;
    }
    try {
      await save.mutateAsync({ date, class: cls, substituteName: name.trim() });
      toast.success("Substitute coverage saved.");
      setName("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Substitute Coverage</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Log substitute teachers when the regular teacher is absent.
        </p>
      </div>

      {/* Log new entry form */}
      <Card className="border-border/60 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Log New Entry
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FormField label="Date">
              <Input
                id="sub-date-input"
                type="date"
                value={date}
                max={today}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl"
              />
            </FormField>
            <FormField label="Class">
              <Select
                value={cls}
                onValueChange={(v) => setCls(v as "8" | "9" | "10")}
              >
                <SelectTrigger id="sub-class-select" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="8">Class 8</SelectItem>
                  <SelectItem value="9">Class 9</SelectItem>
                  <SelectItem value="10">Class 10</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Substitute Teacher Name">
              <Input
                id="sub-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
                className="rounded-xl"
                placeholder="Enter teacher's name"
              />
            </FormField>
          </div>
          <Button
            id="sub-save-btn"
            className="w-full rounded-xl"
            onClick={handleSave}
            disabled={save.isPending}
          >
            <UserCheck className="mr-2 h-4 w-4" />
            {save.isPending ? "Saving..." : "Save Coverage"}
          </Button>
        </CardContent>
      </Card>

      {/* Entries list */}
      <Card className="border-border/60 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            This Month — {format(new Date(thisMonth + "-01"), "MMMM yyyy")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Loading…
            </p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No substitute coverage logged this month.
            </p>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{entry.substituteName}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Class {entry.class} · {formatIndianDate(entry.date)}
                    </p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove the substitute record for{" "}
                          <strong>{entry.substituteName}</strong> on{" "}
                          {formatIndianDate(entry.date)} (Class {entry.class}).
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">
                          Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                          className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() =>
                            remove
                              .mutateAsync({ id: entry.id, month: thisMonth })
                              .then(() => toast.success("Entry deleted."))
                              .catch((e) => toast.error((e as Error).message))
                          }
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
