import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { cn } from "@/lib/utils";

/**
 * OfflineBanner — modern floating pill style.
 *
 * Offline: dark pill slides up from bottom with an animated red pulsing dot.
 * Back online: pill switches to green with a pulsing green dot, then fades out after 2.5s.
 * Spring enter animation via cubic-bezier for a polished feel.
 */
export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const queryClient = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [backOnline, setBackOnline] = useState(false);
  const [entered, setEntered] = useState(false);

  // Control visibility based on network state
  useEffect(() => {
    if (!isOnline) {
      setBackOnline(false);
      setVisible(true);
    } else if (visible) {
      // Back online — refresh all active queries immediately
      queryClient.invalidateQueries();
      setBackOnline(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setBackOnline(false);
      }, 2500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  // Trigger enter animation after element is in the DOM
  useEffect(() => {
    if (!visible) {
      setEntered(false);
      return;
    }
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setEntered(true)),
    );
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-6 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div
        id="offline-status-pill"
        className="pointer-events-auto"
        style={{
          // Spring bounce enter: overshoots slightly then settles
          transform: entered ? "translateY(0)" : "translateY(16px)",
          opacity: entered ? 1 : 0,
          transition:
            "transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease",
        }}
      >
        <div
          className={cn(
            "flex items-center gap-2.5 px-4 py-2.5 shadow-xl text-[13px] font-semibold select-none",
            backOnline ? "rounded-full" : "rounded-2xl",
            backOnline
              ? "bg-green-600 text-white"
              : "bg-gray-900 text-white dark:bg-gray-700",
          )}
        >
          {/* Animated pulsing dot */}
          <span className="relative flex h-2 w-2 shrink-0">
            <span
              className={cn(
                "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
                backOnline ? "bg-green-300" : "bg-red-400",
              )}
            />
            <span
              className={cn(
                "relative inline-flex h-2 w-2 rounded-full",
                backOnline ? "bg-green-300" : "bg-red-500",
              )}
            />
          </span>

          <span>
            {backOnline ? (
              "Back online"
            ) : (
              <span className="flex flex-col">
                <span>No internet connection</span>
                <span className="text-[11px] font-normal opacity-60">
                  Please check your internet connection
                </span>
              </span>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
