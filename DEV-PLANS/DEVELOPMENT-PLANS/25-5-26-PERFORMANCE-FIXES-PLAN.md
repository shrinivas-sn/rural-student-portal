# 25-5-26 — Performance Fixes Plan

## Problem
User reports the app feels slow between page navigations. Investigation
shows the slowness is NOT caused by TanStack Router itself — it's caused
by four specific issues in our own code that defeat React/Query/Router
optimizations.

## Root causes identified

1. **Hydration mismatch in `Header` (src/routes/_app.tsx)**
   - `format(new Date(), ...)` and `useIsOnline()` return different
     values on server vs client.
   - React throws away the entire SSR tree and re-renders client-side
     on every navigation, making the UI feel laggy.
   - Visible in runtime errors: the `Offline` badge / "Today" block
     diff shown by React.

2. **`<main key={pathname}>` forces full unmount on every navigation**
   - Every page change throws away and rebuilds the entire routed
     subtree instead of letting React reconcile.
   - Cards re-mount, Firestore subscriptions re-init, animations re-run.

3. **`refetchOnWindowFocus: true` in router.tsx**
   - Every tab focus triggers refetches across all active queries.

4. **No default `staleTime`** — queries are considered stale
   immediately, so navigating back to a page refetches instead of
   showing the cache.

## Fixes

### Fix 1 — Header hydration
- Reuse the existing `mounted` flag in `Header` to gate the
  date string and offline badge so SSR output matches the first
  client render.

### Fix 2 — Remove `key={pathname}` on `<main>`
- Drop the `key`. The fade-in animation still plays because the
  routed components themselves mount on navigation; we just stop
  blowing away the entire layout subtree.

### Fix 3 + 4 — Router/Query defaults
- Remove `refetchOnWindowFocus: true` and `refetchOnReconnect: true`
  from the default `QueryClient` (kept on per-query basis where it
  matters; Firestore `onSnapshot` already gives realtime updates).
- Add `staleTime: 30_000` default so back-navigation uses cache.

## Safety
- No business logic touched.
- No Firestore subscriptions changed.
- No route file structure changed.
- TanStack Router/Start stays — migration to React Router was
  considered and rejected (would break SSR, Worker build, and not
  fix the actual issues).