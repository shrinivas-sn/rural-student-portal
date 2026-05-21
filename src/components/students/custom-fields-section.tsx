import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import type { CustomField } from "@/lib/types";

/**
 * Editable list of custom key-value fields for a student record.
 */
export function CustomFieldsSection({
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
            No custom fields yet. Click &quot;Add Field&quot; to add extra info.
          </p>
        )}
      </div>
    </div>
  );
}
