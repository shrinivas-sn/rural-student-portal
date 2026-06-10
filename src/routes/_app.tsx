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
  Search,
  Bell,
  ChevronRight,
  Megaphone,
  WifiOff,
  Users,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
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
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/auth-context";
import { useTheme } from "@/contexts/theme-context";
import { useVoiceCommand, speak } from "@/hooks/use-voice-command";
import { useIdleTimeout } from "@/hooks/use-idle-timeout";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useNotices } from "@/hooks/use-notices";
import { useRouter } from "@tanstack/react-router";
import { SignInDialog } from "@/components/auth/sign-in-dialog";
import { AppTourDialog } from "@/components/tour/app-tour-dialog";
import { PromoteDialog } from "@/components/students/promote-dialog";
import { MobileNav } from "@/components/layout/mobile-nav";
import { GlobalSearch } from "@/components/layout/global-search";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { LanguageToggle } from "@/components/common/language-toggle";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex flex-1 flex-col min-w-0">
          <Header onOpenSearch={() => setSearchOpen(true)} />
          <main className="flex-1 animate-in fade-in duration-200 p-4 pb-24 md:p-6 md:pb-6">
            <Outlet />
          </main>
        </div>
        <MobileNav />
        {/* Global search — self-contained, remove to disable */}
        <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      </div>
    </SidebarProvider>
  );
}

const classes = [
  { id: "8", labelKey: "8" },
  { id: "9", labelKey: "9" },
  { id: "10", labelKey: "10" },
];

function AppSidebar() {
  const { user, role, isDemoMode, signOut } = useAuth();
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { isMobile, setOpenMobile } = useSidebar();
  const [tourOpen, setTourOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const isAdmin = role === "admin";

  useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [pathname, isMobile, setOpenMobile]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePromote = () => setPromoteOpen(true);
    const handleTour = () => setTourOpen(true);
    document.addEventListener("trigger-promote-dialog", handlePromote);
    document.addEventListener("trigger-tour-dialog", handleTour);
    return () => {
      document.removeEventListener("trigger-promote-dialog", handlePromote);
      document.removeEventListener("trigger-tour-dialog", handleTour);
    };
  }, []);

  return (
    <>
      <Sidebar collapsible="offcanvas">
        {/* ── Logo area ── */}
        <SidebarHeader className="border-b border-sidebar-border">
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary shadow-soft">
              <img
                src="/images/app-logo.png"
                alt="Student Portal"
                className="h-6 w-6 object-contain brightness-0 invert"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[13px] font-semibold tracking-tight">
                Student Portal
              </span>
              <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                Student Portal
              </span>
            </div>
            <SidebarTrigger className="ml-auto shrink-0 text-muted-foreground hover:text-foreground" />
          </div>
        </SidebarHeader>

        <SidebarContent 
          className="px-2 py-3"
          onClick={() => {
            if (isMobile) {
              setOpenMobile(false);
            }
          }}
        >
          {/* ── Overview ── */}
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              {t("nav.overview")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/"}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname === "/"
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/">
                      <LayoutDashboard className="h-4 w-4" />
                      <span>{t("nav.dashboard")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/notices"}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname === "/notices"
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/notices">
                      <Megaphone className="h-4 w-4" />
                      <span>{t("nav.noticeBoard")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* ── Classes ── */}
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              {t("nav.classes")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {classes.map((c) => {
                  const active = pathname === `/class/${c.id}`;
                  return (
                    <SidebarMenuItem key={c.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        className={cn(
                          "rounded-xl font-medium transition-all",
                          active
                            ? "bg-primary/10 text-primary"
                            : "text-foreground/70 hover:bg-accent hover:text-foreground",
                        )}
                      >
                        <Link to="/class/$classId" params={{ classId: c.id }}>
                          <GraduationCap className="h-4 w-4" />
                          <span>{t("nav.class")} {c.labelKey}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* ── AI Tools ── */}
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              {t("nav.aiTools")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {[
                  {
                    to: "/attendance",
                    label: t("nav.markAttendance"),
                    icon: ScanFace,
                    active: pathname === "/attendance",
                  },
                  {
                    to: "/mood",
                    label: t("nav.classMood"),
                    icon: Smile,
                    active: pathname === "/mood",
                  },
                ].map((item) => (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      asChild
                      isActive={item.active}
                      className={cn(
                        "rounded-xl font-medium transition-all",
                        item.active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground/70 hover:bg-accent hover:text-foreground",
                      )}
                    >
                      <Link to={item.to as any}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>


          {/* ── Admin ── */}
          <SidebarGroup>
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
              {t("nav.admin")}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {/* Promote Students — Admin only */}
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setPromoteOpen(true)}
                    disabled={isDemoMode}
                    className="rounded-xl font-medium text-foreground/70 hover:bg-accent hover:text-foreground transition-all"
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                    <span>{t("nav.promoteStudents")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {/* Staff Management — Admin only */}
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/staff"}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname === "/staff"
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/staff">
                      <Users className="h-4 w-4" />
                      <span>{t("nav.staffManagement")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {/* Reports */}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith("/reports") || pathname.startsWith("/attendance/")}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname.startsWith("/reports") || pathname.startsWith("/attendance/")
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/reports">
                      <FileBarChart className="h-4 w-4" />
                      <span>{t("nav.reports")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              {/* Test Marks — Admin + Teacher */}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith("/marks")}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname.startsWith("/marks")
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/marks">
                      <ClipboardCheck className="h-4 w-4" />
                      <span>{t("nav.testMarks")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              {/* School Calendar — Admin only */}
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/calendar"}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname === "/calendar"
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/calendar">
                      <CalendarDays className="h-4 w-4" />
                      <span>{t("nav.schoolCalendar")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {/* Class Assignments — Admin only */}
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/class-assignments"}
                    className={cn(
                      "rounded-xl font-medium transition-all",
                      pathname === "/class-assignments"
                        ? "bg-primary/10 text-primary"
                        : "text-foreground/70 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <Link to="/class-assignments">
                      <BookOpen className="h-4 w-4" />
                      <span>{t("nav.assignTeachers")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* ── User Guide — standalone, below Admin ── */}
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setTourOpen(true)}
                    className="rounded-xl font-medium text-foreground/70 hover:bg-accent hover:text-foreground transition-all"
                  >
                    <HelpCircle className="h-4 w-4" />
                    <span>{t("nav.userGuide")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {/* ── Footer: user + sign in/out ── */}
        <SidebarFooter 
          className="border-t border-sidebar-border px-2 py-3"
          onClick={() => {
            if (isMobile) {
              setOpenMobile(false);
            }
          }}
        >
          {user ? (
            <div className="flex items-center gap-2 rounded-xl px-2 py-2 group">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-semibold">
                {user.displayName?.[0] ?? "A"}
              </div>
              <div className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-[12px] font-semibold">
                  {user.displayName ?? "Admin"}
                </span>
                <span className="truncate text-[10px] text-muted-foreground">
                  {user.email ?? "Staff"}
                </span>
                {/* Role chip */}
                {role && (
                  <span className={cn(
                    "mt-0.5 inline-block rounded-full px-2 py-px text-[9px] font-bold uppercase tracking-wider",
                    role === "admin"
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground",
                  )}>
                    {role === "admin" ? `👑 ${t("common.admin")}` : t("common.teacher")}
                  </span>
                )}
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Sign out"
                    className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:text-destructive"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("common.signOutQuestion")}</AlertDialogTitle>
                    <AlertDialogDescription>{t("auth.signOutAdminDesc")}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl">{t("common.cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => signOut()}
                      className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {t("common.signOut")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ) : (
            <SidebarMenuButton
              onClick={() => setSignInOpen(true)}
              className="rounded-xl font-medium text-foreground/70 hover:bg-accent hover:text-foreground transition-all"
            >
              <LogIn className="h-4 w-4" />
              <span>{t("common.staffAccess")}</span>
              <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-50" />
            </SidebarMenuButton>
          )}
          {/* Student / Parent Portal entry point — always visible so parents can find it easily */}
          <Link
            to="/student-login"
            className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-border/60 py-2 text-[11px] font-semibold text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-all"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            {t("common.studentParentPortal")} →
          </Link>
        </SidebarFooter>
      </Sidebar>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      <AppTourDialog open={tourOpen} onOpenChange={setTourOpen} />
      <PromoteDialog open={promoteOpen} onOpenChange={setPromoteOpen} />
    </>
  );
}

function Header({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { isDemoMode, user, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Auto sign-out after 30 min of inactivity — only for real signed-in users.
  useIdleTimeout({
    enabled: !!user && !isDemoMode,
    onWarn: () =>
      toast.warning(t("auth.idleWarn"), {
        duration: 60000,
        id: "idle-warning",
      }),
    onSignOut: () => {
      toast.dismiss("idle-warning");
      signOut();
      toast.info(t("auth.idleSignedOut"));
    },
  });

  // Fetch notices for read-notices voice intent
  const { data: notices = [] } = useNotices();

  const handleIntent = useCallback(
    (intent: any) => {
      if (intent.kind === "navigate") {
        if (intent.to === "dashboard") {
          speak("Opening Dashboard.");
          router.navigate({ to: "/" });
        } else if (intent.to === "attendance") {
          speak("Opening Attendance.");
          router.navigate({ to: "/attendance" });
        } else if (intent.to === "mood") {
          speak("Opening Mood Monitor.");
          router.navigate({ to: "/mood" });
        } else if (intent.to === "reports") {
          speak("Opening Reports.");
          router.navigate({ to: "/reports" });
        } else if (intent.to === "notices") {
          speak("Opening Notices.");
          router.navigate({ to: "/notices" });
        }
      }
      if (intent.kind === "start" && intent.what === "attendance") {
        speak("Opening Attendance.");
        router.navigate({ to: "/attendance" });
      }
      if (intent.kind === "start" && intent.what === "mood") {
        speak("Opening Mood Monitor.");
        router.navigate({ to: "/mood" });
      }
      if (intent.kind === "download-report") {
        speak(`Opening Class ${intent.classId} report.`);
        router.navigate({
          to: "/attendance/$classId",
          params: { classId: intent.classId },
        });
      }
      if (intent.kind === "read-notices") {
        if (notices.length === 0) {
          speak("There are no notices on the board today.");
        } else {
          const count = notices.length;
          const noticeWord = count === 1 ? "notice" : "notices";
          let speechText = `There are ${count} ${noticeWord} on the board. `;
          notices.forEach((n: any, idx: number) => {
            speechText += `Notice ${idx + 1}: ${n.title}. ${n.body}. `;
          });
          speak(speechText);
          toast.info("Reading notices aloud...");
        }
      }
    },
    [router, notices],
  );
  const { isListening, toggle: toggleVoice } = useVoiceCommand(handleIntent);

  // PWA — network status. Remove this line + badge JSX below to disable offline indicator.
  const isOnline = useOnlineStatus();

  // Defer date formatting until after hydration to avoid SSR/client mismatch
  // (server timezone/locale differs from the user's browser).
  const today = mounted ? format(new Date(), "EEEE, dd MMMM yyyy") : "";

  const { state, isMobile, openMobile } = useSidebar();
  const showHeaderTrigger = isMobile ? !openMobile : state === "collapsed";

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-border bg-card px-3 md:px-5 shadow-card">
      {/* Left: hamburger (mobile/collapsed) + search */}
      {showHeaderTrigger && (
        <SidebarTrigger className="shrink-0 text-muted-foreground hover:text-foreground" />
      )}

      {/* Search bar — visible on md+. Click opens GlobalSearch dialog. */}
      <div className="relative hidden flex-1 max-w-sm md:flex">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder={t("common.searchPlaceholder")}
          className="h-9 w-full cursor-pointer rounded-xl border border-border bg-background pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
          readOnly
          onClick={onOpenSearch}
        />
      </div>

      {/* Right: offline badge + date + controls + user */}
      <div className="ml-auto flex items-center gap-2">
        {/* PWA offline badge — remove this block to disable */}
        {mounted && !isOnline && (
          <span className="hidden items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[11px] font-semibold text-warning sm:flex">
            <WifiOff className="h-3 w-3" />
            {t("common.offline")}
          </span>
        )}
        {/* Today's date — desktop only */}
        <div className="hidden flex-col items-end leading-tight lg:flex">
          <span className="text-[11px] font-medium text-muted-foreground">{t("common.today")}</span>
          <span className="text-[12px] font-semibold" suppressHydrationWarning>{today}</span>
        </div>

        <div className="h-5 w-px bg-border hidden lg:block" />

        {/* Language switch */}
        <LanguageToggle />

        {/* Voice command */}
        <Button
          variant={isListening ? "default" : "ghost"}
          size="icon"
          onClick={toggleVoice}
          title={t("common.voiceCommand")}
          className="h-9 w-9 rounded-xl"
        >
          <Mic className="h-4 w-4" />
        </Button>

        {/* Notification bell */}
        <Button
          variant="ghost"
          size="icon"
          title={t("common.notifications")}
          className="relative h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground"
        >
          <Bell className="h-4 w-4" />
        </Button>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          title={t("common.toggleTheme")}
          className="h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground"
          suppressHydrationWarning
        >
          {mounted ? (
            theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4 opacity-0" aria-hidden />
          )}
        </Button>

        <div className="h-5 w-px bg-border" />

        {/* User avatar */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-soft">
            {isDemoMode ? "D" : (user?.displayName?.[0] ?? "A")}
          </div>
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="text-[12px] font-semibold">
              {isDemoMode ? t("common.demoUser") : (user?.displayName?.split(" ")[0] ?? t("common.admin"))}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {isDemoMode ? t("common.demoReadOnly") : t("common.staff")}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
