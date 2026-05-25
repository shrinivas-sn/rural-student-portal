import { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { cn } from "@/lib/utils";

/**
 * OfflineBanner — displays a slim fixed top banner when the user is offline.
 * On reconnection it briefly shows "Back online ✓" then fades out.
 * Placed once in __root.tsx so it covers the entire app.
 */
export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setShowBackOnline(false);
      setVisible(true);
    } else if (visible) {
      // Was offline — briefly show "Back online" then hide
      setShowBackOnline(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setShowBackOnline(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  if (!visible) return null;

  return (
    <div
      id="offline-banner"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold transition-all duration-300",
        showBackOnline
          ? "bg-green-600 text-white"
          : "bg-yellow-500 text-yellow-950",
      )}
    >
      {showBackOnline ? (
        <>
          <Wifi className="h-3.5 w-3.5 shrink-0" />
          Back online ✓
        </>
      ) : (
        <>
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          You are offline — data may not be up to date
        </>
      )}
    </div>
  );
}
