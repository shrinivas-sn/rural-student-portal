import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScanFace } from "lucide-react";
import { FaceScanDialog } from "@/components/students/face-scan-dialog";

/**
 * Button that opens the face-scan dialog and returns the captured descriptor.
 */
export function FaceScanButton({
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
      <FaceScanDialog
        open={open}
        onOpenChange={setOpen}
        onCaptured={onDescriptor}
      />
    </>
  );
}
