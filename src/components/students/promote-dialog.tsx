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
  onOpenChange: (o: boolean) => void;
}) {
  const { data: students } = useStudents();
  const promote = usePromoteStudents();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Promote all students?</AlertDialogTitle>
          <AlertDialogDescription>
            Class 8 → 9, Class 9 → 10, Class 10 → Graduated. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              try {
                await promote.mutateAsync(students ?? []);
                toast.success("Students promoted.");
                onOpenChange(false);
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          >
            Promote
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
