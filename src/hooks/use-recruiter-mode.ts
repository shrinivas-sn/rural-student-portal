// Recruiter Sandbox Mode — detection and session management.
// Reads the `?mode=recruiter` URL param once on load and stores the flag
// in sessionStorage so it persists across SPA navigations but resets
// when the browser tab is closed.
import { useEffect, useState } from "react";

const SESSION_KEY = "recruiter_mode";

function detectAndStore(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "recruiter") {
    sessionStorage.setItem(SESSION_KEY, "1");
    return true;
  }
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

let _cached: boolean | null = null;

/** Returns true if this session was started via ?mode=recruiter */
export function isRecruiterMode(): boolean {
  if (_cached !== null) return _cached;
  _cached = detectAndStore();
  return _cached;
}

/** React hook version of isRecruiterMode() — reactive to first render. */
export function useIsRecruiterMode(): boolean {
  const [recruiter] = useState<boolean>(() => isRecruiterMode());
  return recruiter;
}

/** Clears the recruiter session (used internally — not exposed to recruiter UI). */
export function clearRecruiterMode(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(SESSION_KEY);
  }
  _cached = null;
}
