import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useStudents } from "@/hooks/use-students";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { GraduationCap, User } from "lucide-react";

/**
 * Global student search — opens with Ctrl+K or clicking the header search bar.
 * Searches all students by name or roll number and navigates to their profile.
 * Self-contained: remove this component and its call in _app.tsx to disable.
 */
export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { data: students = [] } = useStudents();

  // Ctrl+K shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [onOpenChange]);

  const handleSelect = (studentId: string) => {
    onOpenChange(false);
    navigate({ to: "/student/$studentId", params: { studentId } });
  };

  // Group by class
  const byClass: Record<string, typeof students> = {};
  for (const s of students) {
    const key = `Class ${s.standard}`;
    if (!byClass[key]) byClass[key] = [];
    byClass[key].push(s);
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search students by name or roll number..." />
      <CommandList>
        <CommandEmpty>No students found.</CommandEmpty>
        {Object.entries(byClass).map(([cls, list]) => (
          <CommandGroup key={cls} heading={cls}>
            {list.map((s) => (
              <CommandItem
                key={s.id}
                value={`${s.name} ${s.rollNumber ?? ""} ${s.standard}`}
                onSelect={() => handleSelect(s.id)}
                className="flex items-center gap-3 cursor-pointer"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary text-xs font-bold">
                  {s.name?.[0] ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{s.name}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <GraduationCap className="h-3 w-3" />
                    Class {s.standard}
                    {s.rollNumber && (
                      <>
                        <span>·</span>
                        <User className="h-3 w-3" />
                        Roll {s.rollNumber}
                      </>
                    )}
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
