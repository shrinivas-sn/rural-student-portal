import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, FileText, Download as DownloadIcon } from "lucide-react";
import { toDownloadUrl } from "@/lib/cloudinary";
import type { StudentDocument } from "@/lib/types";

/**
 * List of uploaded documents for a student, with upload / download / remove actions.
 */
export function DocumentsSection({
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
