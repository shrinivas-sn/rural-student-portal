import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  GraduationCap,
  Users,
  Camera,
  Smile,
  ArrowUp,
  BookOpen,
  IdCard,
  LogOut,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/auth-context";
import { SignInDialog } from "@/components/auth/sign-in-dialog";
import { PromoteDialog } from "@/components/students/promote-dialog";
import { AppTourDialog } from "@/components/tour/app-tour-dialog";

type ClassItem = { label: string; href: string; standard: string; icon?: typeof GraduationCap };
const classItems: ClassItem[] = [
  { label: "8th Class", href: "/class/8", standard: "8" },
  { label: "9th Class", href: "/class/9", standard: "9" },
  { label: "10th Class", href: "/class/10", standard: "10" },
  { label: "Graduated", href: "/class/graduated", standard: "graduated", icon: GraduationCap },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  const { user, isDemoMode, signOut } = useAuth();
  const navigate = useNavigate();
  const [signInOpen, setSignInOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const isActive = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="border-b border-sidebar-border">
          <div className="flex flex-col items-center gap-2 px-2 py-3">
            {!collapsed ? (
              <>
                <img
                  src="/school-logo.jpg"
                  alt="GHS Kotabagi"
                  className="w-full max-w-[180px] rounded-lg shadow-sm object-cover"
                />
                <div className="text-center">
                  <h1 className="font-bold text-sidebar-foreground text-lg leading-tight">
                    GHS Kotabagi
                  </h1>
                  <p className="text-xs text-muted-foreground font-medium">Student Portal</p>
                </div>
              </>
            ) : (
              <img
                src="/school-logo.jpg"
                alt="GHS"
                className="w-8 h-8 rounded object-cover"
              />
            )}
          </div>

          {!collapsed && (
            <div className="flex items-center gap-3 px-2 pb-3">
              <Avatar className="w-9 h-9">
                <AvatarImage src={user?.photoURL ?? undefined} />
                <AvatarFallback>
                  {isDemoMode ? "G" : user?.displayName?.[0] ?? "A"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {isDemoMode ? "Guest Recruiter" : user?.displayName ?? "Admin"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {isDemoMode ? "Demo Mode Access" : user?.email}
                </p>
              </div>
            </div>
          )}
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Classes</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {classItems.map((item) => {
                  const Icon = item.icon ?? Users;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive(item.href)}>
                        <Link to={item.href}>
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {isDemoMode && (
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setSignInOpen(true)}>
                      <IdCard className="w-4 h-4" />
                      <span>Staff Access</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/attendance")}>
                    <Link to="/attendance">
                      <Camera className="w-4 h-4" />
                      <span>Mark Attendance</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/mood")}>
                    <Link to="/mood">
                      <Smile className="w-4 h-4 text-yellow-500" />
                      <span>Class Mood</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setPromoteOpen(true)}>
                    <ArrowUp className="w-4 h-4" />
                    <span>Promote Students</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setTourOpen(true)}>
                    <BookOpen className="w-4 h-4" />
                    <span>User Guide</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {!isDemoMode && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={async () => {
                        await signOut();
                        navigate({ to: "/" });
                      }}
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="text-xs text-muted-foreground px-3 py-2">
          {!collapsed && <span>v2.0 · React</span>}
        </SidebarFooter>
      </Sidebar>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      <PromoteDialog open={promoteOpen} onOpenChange={setPromoteOpen} />
      <AppTourDialog open={tourOpen} onOpenChange={setTourOpen} />
    </>
  );
}
