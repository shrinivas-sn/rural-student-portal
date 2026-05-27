import { useState, useMemo } from "react";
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
import {
  GraduationCap,
  User,
  LayoutDashboard,
  ScanFace,
  Smile,
  FileBarChart,
  Bell,
  HelpCircle,
  Users,
} from "lucide-react";
import { fuzzyMatchStudent } from "@/lib/fuzzy-match";

interface NavigationItem {
  id: string;
  label: string;
  to: string;
  icon: any;
  keywords: string[];
}

interface ActionItem {
  id: string;
  label: string;
  eventName: string;
  icon: any;
  keywords: string[];
}

// 1. Navigation items with rich keyword descriptors
const NAVIGATION_ITEMS: NavigationItem[] = [
  { id: "dashboard", label: "Dashboard / Home", to: "/", icon: LayoutDashboard, keywords: ["dashboard", "home", "main", "overview", "index"] },
  { id: "attendance", label: "Mark Attendance", to: "/attendance", icon: ScanFace, keywords: ["attendance", "scan", "camera", "face", "register", "roll call", "mark"] },
  { id: "mood", label: "Mood Monitor", to: "/mood", icon: Smile, keywords: ["mood", "monitor", "emotion", "expression", "camera", "facial"] },
  { id: "reports", label: "Reports & Exports", to: "/reports", icon: FileBarChart, keywords: ["reports", "exports", "pdf", "download", "sheets", "charts", "analytics", "summary"] },
  { id: "notices", label: "Notices Board", to: "/notices", icon: Bell, keywords: ["notices", "board", "news", "announcements", "alerts", "billboard"] },
  { id: "assignments", label: "Class Assignments", to: "/class-assignments", icon: Users, keywords: ["assignments", "teachers", "substitutes", "roster", "classes"] },
  
  // Class-specific report jumps
  { id: "reports-8", label: "Class 8 Attendance Report", to: "/attendance/8", icon: FileBarChart, keywords: ["class 8", "eighth", "attendance", "report", "check", "today", "view"] },
  { id: "reports-9", label: "Class 9 Attendance Report", to: "/attendance/9", icon: FileBarChart, keywords: ["class 9", "ninth", "attendance", "report", "check", "today", "view"] },
  { id: "reports-10", label: "Class 10 Attendance Report", to: "/attendance/10", icon: FileBarChart, keywords: ["class 10", "tenth", "attendance", "report", "check", "today", "view"] },
];

// 2. Action items with rich keyword descriptors
const ACTION_ITEMS: ActionItem[] = [
  { id: "promote", label: "Promote Students", eventName: "trigger-promote-dialog", icon: GraduationCap, keywords: ["promote", "upgrade", "class", "standard", "shift", "graduate"] },
  { id: "tour", label: "Start App Tour", eventName: "trigger-tour-dialog", icon: HelpCircle, keywords: ["tour", "guide", "tutorial", "walkthrough", "onboard", "help"] },
];

/**
 * Natural language helper that cleans the query by stripping common helper words.
 */
function cleanSearchQuery(query: string): string[] {
  const stopwords = new Set([
    "open", "profile", "view", "is", "check", "today", "todays", "of", 
    "to", "go", "for", "the", "a", "an", "s", "show", "me", "look", "up", "find"
  ]);
  
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // remove punctuation
    .split(/\s+/)
    .filter((word) => word && !stopwords.has(word));
}

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { data: students = [] } = useStudents();
  const [searchVal, setSearchVal] = useState("");

  const handleSelectStudent = (studentId: string) => {
    onOpenChange(false);
    setSearchVal("");
    navigate({ to: "/student/$studentId", params: { studentId } });
  };

  const handleSelectNavigation = (to: string) => {
    onOpenChange(false);
    setSearchVal("");
    navigate({ to });
  };

  const handleTriggerAction = (eventName: string) => {
    onOpenChange(false);
    setSearchVal("");
    document.dispatchEvent(new CustomEvent(eventName));
  };

  // ── Smart Filter Logic ──
  const filteredResults = useMemo(() => {
    const raw = searchVal.trim();
    if (!raw) {
      return {
        navigation: NAVIGATION_ITEMS,
        actions: ACTION_ITEMS,
        students: students,
      };
    }

    const tokens = cleanSearchQuery(raw);
    
    // If user stripped everything (e.g., typed only stopwords "show me"), fall back to raw query
    const searchTerms = tokens.length > 0 ? tokens : [raw.toLowerCase()];

    // 1. Filter Navigation Links
    const filteredNav = NAVIGATION_ITEMS.filter((item) => {
      return searchTerms.some((term) =>
        item.label.toLowerCase().includes(term) ||
        item.keywords.some((kw) => kw.includes(term))
      );
    });

    // 2. Filter System Actions
    const filteredActions = ACTION_ITEMS.filter((item) => {
      return searchTerms.some((term) =>
        item.label.toLowerCase().includes(term) ||
        item.keywords.some((kw) => kw.includes(term))
      );
    });

    // 3. Filter Students (Fuzzy + keyword matched)
    // Extract any standard number in the query (8, 9, 10) to help filter by class
    const standardFilter = raw.match(/\b(8|9|10)\b/)?.[1] || null;

    const filteredStudents = students.filter((s) => {
      // If a specific class number was typed, ignore students from other classes
      if (standardFilter && s.standard !== standardFilter) {
        return false;
      }

      // Fuzzy name matching or substring match on name/rollNumber
      return searchTerms.some((term) => {
        const sName = s.name.toLowerCase();
        const sRoll = s.rollNumber?.toLowerCase() || "";
        
        // Match name or roll number
        if (sName.includes(term) || sRoll === term || s.gender === term) return true;
        
        // Fallback to fuzzy phonetic matching
        const fuzzyMatch = fuzzyMatchStudent(term, [s]);
        return fuzzyMatch !== null;
      });
    });

    return {
      navigation: filteredNav,
      actions: filteredActions,
      students: filteredStudents,
    };
  }, [searchVal, students]);

  // Group filtered students by class
  const byClass = useMemo(() => {
    const groups: Record<string, typeof students> = {};
    for (const s of filteredResults.students) {
      const key = `Class ${s.standard}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    }
    return groups;
  }, [filteredResults.students]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} shouldFilter={false}>
      <CommandInput 
        value={searchVal}
        onValueChange={setSearchVal}
        placeholder="Search students, pages, or notices..." 
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {/* ── Category 1: Navigation Jumps ── */}
        {filteredResults.navigation.length > 0 && (
          <CommandGroup heading="Jumps & Navigation">
            {filteredResults.navigation.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  value={item.label}
                  onSelect={() => handleSelectNavigation(item.to)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {/* ── Category 2: Actions ── */}
        {filteredResults.actions.length > 0 && (
          <CommandGroup heading="Actions">
            {filteredResults.actions.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  value={item.label}
                  onSelect={() => handleTriggerAction(item.eventName)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span>{item.label}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {/* ── Category 3: Students ── */}
        {Object.entries(byClass).map(([cls, list]) => (
          <CommandGroup key={cls} heading={cls}>
            {list.map((s) => (
              <CommandItem
                key={s.id}
                value={s.name}
                onSelect={() => handleSelectStudent(s.id)}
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
                    <span>·</span>
                    <span className="capitalize text-[10px]">{s.gender}</span>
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
