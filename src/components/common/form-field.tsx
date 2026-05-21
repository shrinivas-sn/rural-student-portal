import { Label } from "@/components/ui/label";

/**
 * Reusable form field wrapper — uppercase label + children.
 * Used in the student profile form and any future forms.
 */
export function FormField({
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
      <Label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </Label>
      {children}
    </div>
  );
}
