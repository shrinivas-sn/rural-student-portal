import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { LogIn } from "lucide-react";

export function SignInDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { signIn } = useAuth();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Staff Access</DialogTitle>
          <DialogDescription>
            Sign in with your authorized Google account to access admin features.
            Unauthorized accounts remain in Demo Mode.
          </DialogDescription>
        </DialogHeader>
        <Button
          onClick={async () => {
            await signIn();
            onOpenChange(false);
          }}
          className="w-full"
        >
          <LogIn className="mr-2 h-4 w-4" /> Sign in with Google
        </Button>
      </DialogContent>
    </Dialog>
  );
}
