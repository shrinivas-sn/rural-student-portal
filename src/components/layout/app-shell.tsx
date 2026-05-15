import type { ReactNode } from "react";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Mic, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { useVoiceCommand } from "@/hooks/use-voice-command";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: ReactNode }) {
  const { isDemoMode } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const { isListening, toggle } = useVoiceCommand((intent) => {
    if (intent.kind === "navigate") {
      const map = { dashboard: "/", attendance: "/attendance", mood: "/mood" } as const;
      navigate({ to: map[intent.to] });
    } else if (intent.kind === "start" || intent.kind === "stop") {
      navigate({ to: intent.what === "attendance" ? "/attendance" : "/mood" });
      // Dispatch a window event the page can listen to
      window.dispatchEvent(
        new CustomEvent("voice-command", { detail: intent }),
      );
    } else if (intent.kind === "download-report") {
      navigate({
        to: "/attendance/$classId",
        params: { classId: intent.classId },
        search: { download: "1" },
      });
    }
  });

  // Persist theme button state in DOM only after mount
  useEffect(() => {}, []);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col">
          <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
            <div className="flex h-14 items-center gap-3 px-4">
              <SidebarTrigger />
              <h1 className="text-lg font-bold text-foreground">Student Portal</h1>
              {isDemoMode && (
                <Badge
                  variant="outline"
                  className="border-orange-300 bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-900"
                >
                  DEMO MODE
                </Badge>
              )}
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  aria-label="Toggle theme"
                >
                  <Sun className="h-4 w-4 dark:hidden" />
                  <Moon className="h-4 w-4 hidden dark:block" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggle}
                  aria-label="Voice commands"
                  className={cn(
                    "rounded-full transition-all",
                    isListening &&
                      "bg-rose-500 text-white hover:bg-rose-600 animate-pulse",
                  )}
                >
                  <Mic className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
