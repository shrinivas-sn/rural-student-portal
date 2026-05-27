import { useMemo, useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  useNotices,
  useAddNotice,
  useDeleteNotice,
  useTogglePinNotice,
} from "@/hooks/use-notices";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { toast } from "sonner";
import {
  Pin,
  PinOff,
  Trash2,
  Plus,
  Bell,
  BellOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

export const Route = createFileRoute("/_app/notices")({
  component: NoticesPage,
});

function NoticesPage() {
  const { isDemoMode, role, assignedClasses } = useAuth();
  const { data: notices = [], isLoading } = useNotices();
  const addNotice = useAddNotice();
  const deleteNotice = useDeleteNotice();
  const togglePin = useTogglePinNotice();

  // Allowed target classes for the current user:
  // - admin → all + every class
  // - teacher with assignments → only their assigned classes (no "all")
  // - unassigned teacher / recruiter → all + every class (they see everything anyway)
  const allowedTargets = useMemo<Array<"all" | "8" | "9" | "10">>(() => {
    if (role === "teacher" && assignedClasses.length > 0) {
      return assignedClasses.filter((c) => c === "8" || c === "9" || c === "10") as Array<
        "8" | "9" | "10"
      >;
    }
    return ["all", "8", "9", "10"];
  }, [role, assignedClasses]);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetClass, setTargetClass] = useState<"all" | "8" | "9" | "10">(
    allowedTargets[0] ?? "all",
  );
  const [showForm, setShowForm] = useState(false);

  // Keep targetClass valid if the user's allowed list changes (e.g. assignments updated).
  useEffect(() => {
    if (!allowedTargets.includes(targetClass)) {
      setTargetClass(allowedTargets[0] ?? "all");
    }
  }, [allowedTargets, targetClass]);

  const handleAdd = async () => {
    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }
    try {
      await addNotice.mutateAsync({ title, body, targetClass });
      toast.success("Notice posted.");
      setTitle("");
      setBody("");
      setTargetClass(allowedTargets[0] ?? "all");
      setShowForm(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotice.mutateAsync(id);
      toast.success("Notice deleted.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handlePin = async (id: string, pinned: boolean) => {
    try {
      await togglePin.mutateAsync({ id, pinned });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notice Board"
        subtitle="School announcements and important updates."
      >
        {!isDemoMode && (
          <Button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-xl gap-2"
          >
            <Plus className="h-4 w-4" />
            {showForm ? "Cancel" : "New Notice"}
          </Button>
        )}
      </PageHeader>

      {/* ── Add notice form ── */}
      {showForm && !isDemoMode && (
        <Card className="border-primary/30 shadow-card">
          <CardContent className="space-y-3 p-5">
            <h3 className="text-sm font-semibold">Post a New Notice</h3>
            <Input
              placeholder="Title (e.g. School closed on Monday)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-xl"
              maxLength={100}
            />
            <Textarea
              placeholder="Details (optional)"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="rounded-xl resize-none"
              rows={3}
              maxLength={500}
            />
            {/* Target class selector — restricted to what this user is allowed to post to */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Target:</span>
              {allowedTargets.length === 1 ? (
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  {allowedTargets[0] === "all"
                    ? "All Classes"
                    : `Class ${allowedTargets[0]} only`}
                </span>
              ) : (
                <Select
                  value={targetClass}
                  onValueChange={(v) => setTargetClass(v as "all" | "8" | "9" | "10")}
                >
                  <SelectTrigger id="notice-target-class" className="rounded-xl h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedTargets.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c === "all" ? "All Classes" : `Class ${c} only`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleAdd}
                disabled={addNotice.isPending}
                className="rounded-xl"
              >
                {addNotice.isPending ? "Posting..." : "Post Notice"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowForm(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Notice list ── */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-border/60 shadow-card animate-pulse">
              <CardContent className="p-5">
                <div className="h-4 w-1/2 rounded bg-muted mb-2" />
                <div className="h-3 w-3/4 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : notices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <BellOff className="h-7 w-7 text-primary" />
          </div>
          <h3 className="text-base font-semibold">No notices yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {isDemoMode
              ? "Sign in as staff to post notices."
              : "Click “New Notice” to post the first announcement."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map((notice) => {
            const createdDate = notice.createdAt
              ? (() => {
                  try {
                    return formatDistanceToNow(
                      typeof notice.createdAt === "object" && "toDate" in notice.createdAt
                        ? notice.createdAt.toDate()
                        : new Date(notice.createdAt as any),
                      { addSuffix: true },
                    );
                  } catch {
                    return "";
                  }
                })()
              : "";

            return (
              <Card
                key={notice.id}
                className={cn(
                  "border-border/60 shadow-card transition-all",
                  notice.pinned && "border-primary/30 bg-primary/3",
                )}
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    {/* Pin indicator */}
                    {notice.pinned && (
                      <span className="mt-0.5 shrink-0">
                        <Pin className="h-3.5 w-3.5 text-primary" />
                      </span>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-0.5">
                            <h3 className="text-sm font-semibold leading-tight">
                              {notice.title}
                            </h3>
                            {/* Class target badge */}
                            {notice.targetClass && notice.targetClass !== "all" ? (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                                Class {notice.targetClass}
                              </span>
                            ) : (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                All Classes
                              </span>
                            )}
                          </div>
                          {notice.body && (
                            <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">
                              {notice.body}
                            </p>
                          )}
                        </div>

                        {/* Pin & Delete — Admin only */}
                        {!isDemoMode && role === "admin" && (
                          <div className="flex shrink-0 gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-primary"
                              title={notice.pinned ? "Unpin" : "Pin to top"}
                              onClick={() => handlePin(notice.id, notice.pinned)}
                            >
                              {notice.pinned ? (
                                <PinOff className="h-3.5 w-3.5" />
                              ) : (
                                <Pin className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                  title="Delete notice"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete this notice?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    "{notice.title}" will be permanently removed from the notice board.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(notice.id)}
                                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Bell className="h-3 w-3" />
                        <span>{notice.createdBy}</span>
                        {createdDate && (
                          <>
                            <span>·</span>
                            <span>{createdDate}</span>
                          </>
                        )}
                      </div>
                    </div>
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
