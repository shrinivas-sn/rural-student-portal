import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  useStaffRoles,
  useAddStaff,
  useUpdateStaffRole,
  useRemoveStaff,
} from "@/hooks/use-staff-roles";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import { toast } from "sonner";
import {
  Shield,
  ShieldAlert,
  Trash2,
  Plus,
  UserCog,
  Crown,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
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

export const Route = createFileRoute("/_app/staff")({
  component: StaffPage,
});

function StaffPage() {
  const { role, user } = useAuth();
  const { data: staff = [], isLoading } = useStaffRoles();
  const addStaff = useAddStaff();
  const updateRole = useUpdateStaffRole();
  const removeStaff = useRemoveStaff();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [selectedRole, setSelectedRole] = useState<"admin" | "teacher">("teacher");
  const [showForm, setShowForm] = useState(false);

  // ── Access guard: only admins can view this page ──
  if (role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-20 text-center mt-8">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
          <ShieldAlert className="h-7 w-7 text-destructive" />
        </div>
        <h3 className="text-base font-semibold">Access Restricted</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the Principal (Admin) can manage staff access.
        </p>
      </div>
    );
  }

  const handleAdd = async () => {
    if (!email.trim() || !name.trim()) {
      toast.error("Both name and email are required.");
      return;
    }
    try {
      await addStaff.mutateAsync({
        email,
        name,
        role: selectedRole,
        addedBy: user?.email ?? "admin",
      });
      toast.success(`${name} added. They can now sign in with their Google account.`);
      setEmail("");
      setName("");
      setShowForm(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleRoleToggle = async (id: string, currentRole: "admin" | "teacher", memberName: string) => {
    const newRole = currentRole === "admin" ? "teacher" : "admin";
    try {
      await updateRole.mutateAsync({ id, role: newRole });
      toast.success(`${memberName} is now a ${newRole}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleRemove = async (id: string, memberName: string) => {
    try {
      await removeStaff.mutateAsync(id);
      toast.success(`${memberName}'s access has been removed.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Staff Management"
        subtitle="Control who can access the portal and their permission level."
      >
        <Button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl gap-2"
        >
          <Plus className="h-4 w-4" />
          {showForm ? "Cancel" : "Add Staff"}
        </Button>
      </PageHeader>

      {/* ── Add staff form ── */}
      {showForm && (
        <Card className="border-primary/30 shadow-card">
          <CardContent className="space-y-3 p-5">
            <h3 className="text-sm font-semibold">Add a New Staff Member</h3>
            <Input
              placeholder="Full name (e.g. Shrinivas)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl"
            />
            <Input
              placeholder="Gmail address (e.g. teacher@gmail.com)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl"
              type="email"
            />
            <div className="flex gap-2">
              <Button
                variant={selectedRole === "teacher" ? "default" : "outline"}
                className="rounded-xl gap-1.5 flex-1"
                onClick={() => setSelectedRole("teacher")}
              >
                <UserCog className="h-4 w-4" />
                Teacher
              </Button>
              <Button
                variant={selectedRole === "admin" ? "default" : "outline"}
                className="rounded-xl gap-1.5 flex-1"
                onClick={() => setSelectedRole("admin")}
              >
                <Crown className="h-4 w-4" />
                Admin
              </Button>
            </div>
            <Button
              onClick={handleAdd}
              disabled={addStaff.isPending}
              className="rounded-xl w-full"
            >
              {addStaff.isPending ? "Adding..." : "Add Staff Member"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ── Staff list ── */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse border-border/60">
              <CardContent className="p-5">
                <div className="h-4 w-1/3 rounded bg-muted mb-2" />
                <div className="h-3 w-2/3 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : staff.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Users className="h-7 w-7 text-primary" />
          </div>
          <h3 className="text-base font-semibold">No staff members yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Click "Add Staff" to give a teacher access to this portal.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {staff.map((member) => {
            const addedDate = member.addedAt
              ? (() => {
                  try {
                    return formatDistanceToNow(
                      typeof member.addedAt === "object" && "toDate" in member.addedAt
                        ? member.addedAt.toDate()
                        : new Date(member.addedAt as any),
                      { addSuffix: true },
                    );
                  } catch {
                    return "";
                  }
                })()
              : "";

            const isCurrentUser =
              member.email === user?.email?.toLowerCase();

            return (
              <Card key={member.id} className="border-border/60 shadow-card">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {member.name?.[0]?.toUpperCase() ?? "?"}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">{member.name}</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                            member.role === "admin"
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {member.role === "admin" ? "👑 Admin" : "Teacher"}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[10px] text-muted-foreground italic">
                            (you)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {member.email}
                      </p>
                      {addedDate && (
                        <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                          Added {addedDate}
                        </p>
                      )}
                    </div>

                    {/* Actions — hidden for yourself to prevent lockout */}
                    {!isCurrentUser && (
                      <div className="flex shrink-0 gap-1">
                        {/* Promote / Demote — needs confirmation */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 rounded-lg text-[11px] px-2"
                              title={member.role === "admin" ? "Demote to Teacher" : "Promote to Admin"}
                            >
                              <Shield className="h-3 w-3 mr-1" />
                              {member.role === "admin" ? "Demote" : "Promote"}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                {member.role === "admin"
                                  ? `Demote ${member.name} to Teacher?`
                                  : `Promote ${member.name} to Admin?`}
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                {member.role === "admin"
                                  ? `${member.name} will lose Admin privileges and become a regular Teacher.`
                                  : `${member.name} will get full Admin access including deleting students and managing staff.`}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleRoleToggle(member.id, member.role, member.name)}
                                className="rounded-xl"
                              >
                                {member.role === "admin" ? "Demote" : "Promote"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        {/* Remove Staff — needs confirmation */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              title="Remove staff access"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove {member.name}?</AlertDialogTitle>
                              <AlertDialogDescription>
                                {member.name} will immediately lose access to the portal. You can re-add them later.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleRemove(member.id, member.name)}
                                className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
