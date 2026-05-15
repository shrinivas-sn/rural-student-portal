import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useStudents, usePromoteStudents } from "@/hooks/use-students";
import { toast } from "sonner";

export function PromoteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: students = [] } = useStudents();
  const promote = usePromoteStudents();
  const [busy, setBusy] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Promote Students</AlertDialogTitle>
          <AlertDialogDescription>
            Promote all 8th → 9th, 9th → 10th, and 10th → Graduated. This affects
            the entire active roster.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await promote.mutateAsync(students);
                toast.success("Students promoted for the new academic year!");
                onOpenChange(false);
              } catch (err) {
                toast.error("Promotion failed.");
                console.error(err);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Promoting…" : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
