import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { APP_TOUR } from "@/lib/tour-data";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function AppTourDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [i, setI] = useState(0);
  const slide = APP_TOUR[i];
  const Icon = slide.Icon;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setI(0);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className={`h-6 w-6 ${slide.iconClassName}`} />
            {slide.title}
          </DialogTitle>
        </DialogHeader>
        <div
          className="text-sm text-muted-foreground leading-relaxed"
          dangerouslySetInnerHTML={{ __html: slide.description }}
        />
        <div className="flex items-center justify-between pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={i === 0}
            onClick={() => setI((v) => v - 1)}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <span className="text-xs text-muted-foreground">
            {i + 1} / {APP_TOUR.length}
          </span>
          {i === APP_TOUR.length - 1 ? (
            <Button size="sm" onClick={() => onOpenChange(false)}>
              Finish
            </Button>
          ) : (
            <Button size="sm" onClick={() => setI((v) => v + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
