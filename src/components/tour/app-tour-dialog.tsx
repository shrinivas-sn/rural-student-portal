import { useState, useEffect } from "react";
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

  // Always reset to first slide whenever the dialog is opened
  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Icon className={`h-5 w-5 shrink-0 ${slide.iconClassName}`} />
            {slide.title}
          </DialogTitle>
          <p className="text-[12px] text-muted-foreground mt-0.5 pl-7">
            {slide.tagline}
          </p>
        </DialogHeader>

        {/* Bullet points — fixed height so Next button never jumps */}
        <ul className="min-h-[160px] space-y-2.5 py-1">
          {slide.points.map((point) => (
            <li key={point.label} className="flex items-start gap-2.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary/60" />
              <span className="text-sm leading-snug">
                <span className="font-semibold text-foreground">{point.label}</span>
                <span className="text-muted-foreground"> — {point.text}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Navigation */}
        <div className="flex items-center justify-between border-t border-border pt-3">
          <Button
            variant="outline"
            size="sm"
            disabled={i === 0}
            onClick={() => setI((v) => v - 1)}
            className="rounded-xl"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <span className="text-xs text-muted-foreground">
            {i + 1} / {APP_TOUR.length}
          </span>
          {i === APP_TOUR.length - 1 ? (
            <Button size="sm" className="rounded-xl" onClick={() => onOpenChange(false)}>
              Done ✓
            </Button>
          ) : (
            <Button size="sm" className="rounded-xl" onClick={() => setI((v) => v + 1)}>
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
