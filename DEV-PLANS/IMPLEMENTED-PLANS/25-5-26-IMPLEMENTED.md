# Implemented Features — 25 May 2026

---

## F8: WhatsApp Attendance Shareable Card

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-WHATSAPP-ATTENDANCE-CARD-PLAN.md`

### What Was Built
A one-tap "Share Attendance Card" button in the staff-side student profile. It generates a professional, screenshot-friendly attendance summary card and includes a WhatsApp deep link to instantly send a formatted text summary to a parent.

### Files Created
| File | Purpose |
|---|---|
| `src/lib/attendance-utils.ts` | Pure utilities `buildAttendanceCardData()` and `buildWhatsAppText()` (reusable for future features). |
| `src/components/student/attendance-card.tsx` | Pure presentational component that renders the styled UI card. |
| `src/components/student/share-attendance-modal.tsx` | Dialog wrapping the card, handling WhatsApp links and clipboard copy. |

### Files Modified
| File | Change |
|---|---|
| `src/routes/_app/student.$studentId.tsx` | Added the `ShareAttendanceModal` to the "Actions" section on the staff-side student detail view. |

### How It Works
1. Teacher clicks **"Share Attendance Card"** on a student's profile.
2. Modal displays the UI card with the current month's attendance breakdown.
3. If `parentPhone` is saved, clicking **"Send to Parent"** opens a direct WhatsApp chat. Otherwise, it opens the WhatsApp share picker.
4. **"Copy Summary Text"** allows pasting the text summary anywhere.

### Notes
- **Staff-side only:** Added to the teacher dashboard, keeping the student portal fully isolated.
- **Demo Mode Safe:** Fully compatible with demo data since it uses the staff hook.
- **Reusable:** Calculations and text formatting are decoupled from the UI for future PDF/Bulk WhatsApp usage.

---

## F9: Student Portal Visual Polish

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-PLAN.md`

### What Was Built
Visual upgrade to the student-facing portal — home page and attendance page redesigned to feel premium and modern on mobile.

### Files Modified
| File | Change |
|---|---|
| `src/routes/student/index.tsx` | Gradient welcome banner removed (replaced with clean themed heading), circular SVG progress ring for attendance %, colored stat pills (Present / Absent / Working), quick-link tiles with colored accent top borders. |
| `src/routes/student/attendance.tsx` | Summary stat strip (Present / Absent / Holiday pills) above the calendar, bigger calendar cells, colored dot indicators replacing ✓/✗ icons, cleaned-up legend. |

### Notes
- No new hooks, Firestore calls, or npm packages.
- No logic or data flow changes — purely visual.

---

## F10: Offline & Online Status Detection

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-PLAN.md`

### What Was Built
A modern floating pill notification that detects and displays the user's network status in real time across the entire app. On reconnection, all active data queries are automatically refreshed.

### Files Created
| File | Purpose |
|---|---|
| `src/hooks/use-online-status.ts` | Hook — listens to browser `online`/`offline` events, reads `navigator.onLine` on first render. |
| `src/components/common/offline-banner.tsx` | Floating pill UI — red pulsing dot offline, green "Back online" on reconnect, spring slide-in animation. Calls `queryClient.invalidateQueries()` on reconnect to refresh all data. |

### Files Modified
| File | Change |
|---|---|
| `src/routes/__root.tsx` | `<OfflineBanner />` added inside `QueryClientProvider` — covers every page in the app. |
| `src/router.tsx` | `refetchOnReconnect: true` and `refetchOnWindowFocus: true` made explicit on the `QueryClient`. |

### Notes
- Fully passive when online — zero performance impact.
- General-purpose integration guide saved at `DEV-PLANS/APP-RELATED-CONTENT/OFFLINE-ONLINE-INTEGRATION-GUIDE.md`.

---

## F12: Substitute Teacher Coverage

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-PLAN.md`

### What Was Built
An admin-only page to log which teacher covered a class when the regular teacher was absent. A simple, permanent daily diary of substitute coverage for the principal's reference.

### Files Created
| File | Purpose |
|---|---|
| `src/hooks/use-substitute-coverage.ts` | Data hook — realtime fetch, save, delete for `substitute_coverage` Firestore collection. Never demo-prefixed. |
| `src/routes/_app/substitute.tsx` | Admin-only page — form to log new entries, list of this month's records with delete confirmation. |

### Files Modified
| File | Change |
|---|---|
| `src/routes/_app.tsx` | "Substitute Coverage" sidebar link added under Admin section — visible to admin only. |

### How It Works
1. Admin selects date, class (8/9/10), and substitute teacher's name → Save.
2. All entries for the current month appear below as a list (Date · Class · Teacher Name).
3. Each entry can be deleted via an `AlertDialog` confirmation.
4. Real-time updates via `onSnapshot`.

### Notes
- Admin access only — teachers won't see this page or the sidebar link.
- `substitute_coverage` is never demo-prefixed (real school data, same rule as `school_calendar`).
- Future enhancement planned: once Class Teacher Assignment is built, this will be upgraded to show "Regular teacher vs Substitute" with optional temporary scanner access. See `DEV-PLANS/FUTURE-DEV-PLANS.md`.

---

## Performance Fixes (React Rendering Optimization)

**Reference Plan:** `DEV-PLANS/DEVELOPMENT-PLANS/25-5-26-PERFORMANCE-FIXES-PLAN.md`

### What Was Built
Optimized the React rendering and React Query behavior to completely eliminate the lag between page navigations.

### Root Causes Fixed
1. **Header Hydration Mismatch:** The `format(new Date(), ...)` and offline badge mismatched between SSR and client, causing React to throw away the whole SSR tree.
2. **`<main key={pathname}>` Full Unmounts:** The key was forcing the entire UI subtree to unmount and remount on every route change.
3. **Query Refetching Spam:** `refetchOnWindowFocus` forced all queries to re-run every time the browser tab was focused.
4. **Immediate Stale Cache:** No default `staleTime` meant navigating "back" caused an immediate refetch instead of instantly showing the cache.

### How It Was Fixed
- Added a `mounted` flag check to the `<Header />` so SSR matches the first client render.
- Removed `key={pathname}` from the `<main>` tag so React reconciles smoothly.
- Removed `refetchOnWindowFocus: true` and `refetchOnReconnect: true` from the default `QueryClient`.
- Added a default `staleTime: 30_000` (30 seconds) so back-navigation is instant.
