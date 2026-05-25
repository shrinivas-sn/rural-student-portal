# Offline & Online Status Detection — General Integration Guide

**Purpose:** A reusable, step-by-step guide for integrating a modern offline/online detection system into any React web application. This guide is self-contained — any developer or AI agent can follow it to add this feature from scratch into a new or existing app.

**Stack:** React · React Query (`@tanstack/react-query`) · Tailwind CSS · TypeScript

---

## What This Feature Does

1. Detects when the user loses or regains internet connection in real time.
2. Shows a **floating pill notification** at the bottom of the screen:
   - **Offline state:** Dark pill with a red pulsing dot — "No internet connection / Please check your internet connection"
   - **Back online state:** Green pill with a green pulsing dot — "Back online" — auto-dismisses after 2.5 seconds.
3. On reconnect, **automatically re-fetches all stale data** using React Query's `invalidateQueries()` — no manual refresh needed.
4. The pill has a **spring slide-in animation** from the bottom on entry.
5. Works globally — placed once at the app root so it covers every page automatically.

---

## Prerequisites

- React 18+
- `@tanstack/react-query` v5+
- Tailwind CSS (with `animate-ping` utility available)
- TypeScript

No additional npm packages are required.

---

## Step 1 — Create the `useOnlineStatus` Hook

**File:** `src/hooks/use-online-status.ts`

This hook tracks the browser's network connectivity using native window events.

```ts
import { useState, useEffect } from "react";

/**
 * useOnlineStatus — tracks browser connectivity via native window events.
 * Returns true when online, false when offline.
 * Initialises from navigator.onLine so the first render is always accurate.
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
}
```

**Key points:**
- Uses browser's built-in `online`/`offline` window events — no polling, zero overhead.
- Reads `navigator.onLine` on first render so it's always accurate from the start.
- Cleans up event listeners properly on unmount.

---

## Step 2 — Create the `OfflineBanner` Component

**File:** `src/components/common/offline-banner.tsx`

This component is the floating pill UI. It uses the hook above and React Query's `useQueryClient`.

```tsx
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { cn } from "@/lib/utils"; // or your own classname helper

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
      // Back online — force-refresh all active queries immediately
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

  // Trigger spring enter animation after element mounts in DOM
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
          transform: entered ? "translateY(0)" : "translateY(16px)",
          opacity: entered ? 1 : 0,
          // Spring bounce: overshoots slightly then settles for a polished feel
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
          {/* Animated pulsing status dot */}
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

          {/* Text content */}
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
```

---

## Step 3 — Configure the QueryClient

**File:** wherever you initialise `new QueryClient()` (typically `src/router.tsx` or `src/main.tsx`).

Add explicit `defaultOptions` to ensure React Query automatically re-fetches data when connection is restored:

```ts
import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Re-fetch all active queries when internet connection is restored
      refetchOnReconnect: true,
      // Re-fetch when the user returns to the browser tab
      refetchOnWindowFocus: true,
    },
  },
});
```

> **Note:** `refetchOnReconnect` is `true` by default in React Query, but making it explicit ensures it is never accidentally overridden and documents the intent clearly.

---

## Step 4 — Wire into the Root Layout

**File:** Your root layout component (e.g. `src/routes/__root.tsx`, `src/App.tsx`, or `src/layouts/RootLayout.tsx`).

Import and render `<OfflineBanner />` **inside** the `QueryClientProvider` so it can access the query client. Place it once — it will cover every page automatically.

```tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { OfflineBanner } from "@/components/common/offline-banner";

function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* ... other providers (ThemeProvider, AuthProvider, etc.) */}
      <OfflineBanner />
      <Outlet /> {/* or your page content / router outlet */}
    </QueryClientProvider>
  );
}
```

> **Critical:** `<OfflineBanner />` must be rendered **inside** `<QueryClientProvider>` — otherwise `useQueryClient()` will throw an error.

---

## How It All Works Together

```
Browser goes offline
  → window fires "offline" event
  → useOnlineStatus() returns false
  → OfflineBanner becomes visible (spring slide-in animation)
  → Dark pill with red pulsing dot is shown

Browser comes back online
  → window fires "online" event
  → useOnlineStatus() returns true
  → queryClient.invalidateQueries() → all active queries re-fetch fresh data
  → Pill switches to green "Back online" state
  → After 2.5 seconds, pill fades out and is removed from DOM
```

---

## Customisation Reference

| What to change | Where | How |
|---|---|---|
| Pill position | `OfflineBanner` | Change `bottom-6` to `top-6`, `bottom-4`, etc. |
| "Back online" timeout | `OfflineBanner` | Change `2500` (ms) in the `setTimeout` call |
| Offline message text | `OfflineBanner` | Edit the two `<span>` strings |
| Pill colours | `OfflineBanner` | Change `bg-gray-900` (offline) or `bg-green-600` (online) |
| Animation spring | `OfflineBanner` | Adjust the `cubic-bezier` values in the inline style |
| Only invalidate specific queries | `OfflineBanner` | Replace `queryClient.invalidateQueries()` with `queryClient.invalidateQueries({ queryKey: ["your-key"] })` |
| Use without React Query | `OfflineBanner` | Remove `useQueryClient` import and the `invalidateQueries()` call — hook and UI still work independently |

---

## Compatibility Notes

- Works in all modern browsers (Chrome, Firefox, Safari, Edge).
- `navigator.onLine` and the `online`/`offline` events are broadly supported and require no polyfills.
- On mobile (Android/iOS), the same events fire correctly when switching between Wi-Fi and mobile data loss.
- If the app is a **PWA**, this feature pairs naturally with the service worker's network caching — the pill correctly signals to users when they are reading from cache vs. live data.
- This feature is **fully passive when online** — zero performance impact during normal usage.
