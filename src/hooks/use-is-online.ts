import { useEffect, useState } from "react";

/**
 * Returns true when the browser has network access, false when offline.
 * Listens to the browser's native online/offline events.
 *
 * Self-contained — remove this file and its usages in _app.tsx to disable entirely.
 */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState<boolean>(
    // SSR-safe: default to true on server, real value on client
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return online;
}
