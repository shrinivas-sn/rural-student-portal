import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ScanFace,
  Smile,
  ArrowUpCircle,
  LogIn,
  LogOut,
  HelpCircle,
  Sun,
  Moon,
  Mic,
  GraduationCap,
  FileBarChart,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useVoiceCommand } from "@/hooks/use-voice-command";
import { useRouter } from "@tanstack/react-router";
import { SignInDialog } from "@/components/auth/sign-in-dialog";
import { AppTourDialog } from "@/components/tour/app-tour-dialog";
import { PromoteDialog } from "@/components/students/promote-dialog";
import { MobileNav } from "@/components/layout/mobile-nav";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <Header />
          <main
            key={pathname}
            className="flex-1 animate-in fade-in duration-200 p-4 pb-24 md:p-6 md:pb-6"
          >
            <Outlet />
          </main>
        </div>
        <MobileNav />
      </div>
    </SidebarProvider>
  );
}

const classes = [
  { id: "8", label: "Class 8" },
  { id: "9", label: "Class 9" },
  { id: "10", label: "Class 10" },
];

function AppSidebar() {
  const { user, isDemoMode, signOut } = useAuth();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [tourOpen, setTourOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-2.5 px-2 py-2">
            <img
              src="/images/app-logo.png"
              alt="Student Portal"
              className="h-8 w-8 rounded-md object-contain ring-1 ring-border"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">Student Portal</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                GHS Kotabagi
              </span>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Overview</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/"}>
                    <Link to="/">
                      <LayoutDashboard />
                      <span>Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Classes</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {classes.map((c) => (
                  <SidebarMenuItem key={c.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === `/class/${c.id}`}
                    >
                      <Link to="/class/$classId" params={{ classId: c.id }}>
                        <GraduationCap />
                        <span>{c.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>AI Tools</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/attendance"}>
                    <Link to="/attendance">
                      <ScanFace />
                      <span>Mark Attendance</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/mood"}>
                    <Link to="/mood">
                      <Smile />
                      <span>Class Mood</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname.startsWith("/reports") || pathname.startsWith("/attendance/")}>
                    <Link to="/reports">
                      <FileBarChart />
                      <span>Reports</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setPromoteOpen(true)}
                    disabled={isDemoMode}
                  >
                    <ArrowUpCircle />
                    <span>Promote Students</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setTourOpen(true)}>
                    <HelpCircle />
                    <span>User Guide</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          {user ? (
            <SidebarMenuButton onClick={() => signOut()}>
              <LogOut />
              <span className="truncate">Sign out</span>
            </SidebarMenuButton>
          ) : (
            <SidebarMenuButton onClick={() => setSignInOpen(true)}>
              <LogIn />
              <span>Staff Access</span>
            </SidebarMenuButton>
          )}
        </SidebarFooter>
      </Sidebar>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      <AppTourDialog open={tourOpen} onOpenChange={setTourOpen} />
      <PromoteDialog open={promoteOpen} onOpenChange={setPromoteOpen} />
    </>
  );
}

function Header() {
  const { isDemoMode, user } = useAuth();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Stable reference so useVoiceCommand doesn't tear down/recreate recognition
  // on every Header re-render.
  const handleIntent = useCallback(
    (intent: any) => {
      if (intent.kind === "navigate") {
        if (intent.to === "dashboard") router.navigate({ to: "/" });
        if (intent.to === "attendance") router.navigate({ to: "/attendance" });
        if (intent.to === "mood") router.navigate({ to: "/mood" });
      }
      if (intent.kind === "start" && intent.what === "attendance") {
        router.navigate({ to: "/attendance" });
      }
      if (intent.kind === "start" && intent.what === "mood") {
        router.navigate({ to: "/mood" });
      }
      if (intent.kind === "download-report") {
        router.navigate({
          to: "/attendance/$classId",
          params: { classId: intent.classId },
        });
      }
    },
    [router],
  );
  const { isListening, toggle: toggleVoice } = useVoiceCommand(handleIntent);

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-border bg-gradient-to-r from-background via-background to-muted/30 px-3 backdrop-blur-md md:px-5">
      <SidebarTrigger className="shrink-0" />
      <div className="flex items-center gap-3">
        <img
          src="/images/school-logo.jpg"
          alt="GHS Kotabagi"
          className="h-10 w-10 rounded-full object-cover shadow-sm ring-2 ring-primary/20"
        />
        <div className="flex flex-col leading-tight">
          <h1 className="text-sm font-semibold tracking-tight md:text-base">
            GHS Kotabagi
          </h1>
          <span className="hidden text-[11px] text-muted-foreground sm:inline">
            Government High School
          </span>
        </div>
        {isDemoMode ? (
          <Badge variant="secondary" className="ml-1 hidden sm:inline-flex">
            Demo Mode
          </Badge>
        ) : (
          <Badge className="ml-1 hidden sm:inline-flex">
            {user?.displayName?.split(" ")[0] ?? "Admin"}
          </Badge>
        )}
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button
          variant={isListening ? "default" : "ghost"}
          size="icon"
          onClick={toggleVoice}
          title="Voice command"
          className="rounded-full"
        >
          <Mic className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          title="Toggle theme"
          className="rounded-full"
          suppressHydrationWarning
        >
          {mounted ? (
            theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4 opacity-0" aria-hidden />
          )}
        </Button>
      </div>
    </header>
  );
}
