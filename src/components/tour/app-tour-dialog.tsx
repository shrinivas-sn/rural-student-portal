import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { APP_TOUR } from "@/lib/tour-data";
import { cn } from "@/lib/utils";

export function AppTourDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [index, setIndex] = useState(0);
  const slide = APP_TOUR[index];
  const isLast = index === APP_TOUR.length - 1;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setIndex(0);
      }}
    >
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        <div className="bg-muted h-32 flex items-center justify-center">
          <slide.Icon className={cn("w-16 h-16", slide.iconClassName)} />
        </div>
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="text-center">{slide.title}</DialogTitle>
          </DialogHeader>
          <p
            className="text-sm text-muted-foreground leading-relaxed mt-4 text-left"
            dangerouslySetInnerHTML={{ __html: slide.description }}
          />
          <div className="flex justify-center gap-1.5 mt-6">
            {APP_TOUR.map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30",
                )}
              />
            ))}
          </div>
          <div className="flex justify-between items-center mt-6">
            <Button
              variant="ghost"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
            >
              Back
            </Button>
            <Button
              onClick={() => {
                if (isLast) {
                  onOpenChange(false);
                  setIndex(0);
                } else setIndex((i) => i + 1);
              }}
            >
              {isLast ? "Finish" : "Next"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
