import { useEffect, useRef, useCallback } from "react";

const IDLE_MS = 30 * 60 * 1000;   // 30 minutes of no interaction
const WARN_MS = 60 * 1000;         // warn 60 seconds before sign-out

/**
 * Signs the user out after IDLE_MS of inactivity.
 * Shows a warning toast 60 seconds before.
 * Call this ONLY for authenticated non-demo users — pass `enabled: false` to disable.
 *
 * Self-contained: remove hook call in _app.tsx to disable entirely.
 */
export function useIdleTimeout({
  enabled,
  onSignOut,
  onWarn,
}: {
  enabled: boolean;
  onSignOut: () => void;
  onWarn: () => void;
}) {
  const signOutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warned = useRef(false);

  const clear = useCallback(() => {
    if (signOutTimer.current) clearTimeout(signOutTimer.current);
    if (warnTimer.current) clearTimeout(warnTimer.current);
  }, []);

  const reset = useCallback(() => {
    if (!enabled) return;
    clear();
    warned.current = false;

    // Warn 60 seconds before sign-out
    warnTimer.current = setTimeout(() => {
      if (!warned.current) {
        warned.current = true;
        onWarn();
      }
    }, IDLE_MS - WARN_MS);

    // Sign out after full idle period
    signOutTimer.current = setTimeout(() => {
      onSignOut();
    }, IDLE_MS);
  }, [enabled, clear, onSignOut, onWarn]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const events = ["mousemove", "keydown", "touchstart", "click", "scroll"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset(); // start the initial timer

    return () => {
      clear();
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [enabled, reset, clear]);
}
