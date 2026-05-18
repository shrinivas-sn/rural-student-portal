# 📱 Mobile Navigation & Responsive Fixes Plan
**Category:** Mobile UX & Responsiveness  
**Priority:** 🔴 Critical — Implement First

---

## Overview

The app currently uses a desktop sidebar as its only navigation. On mobile phones (which most rural school teachers use), this collapses into a tiny icon that is hard to find and use. Every page also has small touch targets, overflowing buttons, and un-scrollable tables on small screens. This file covers all fixes needed to make the app fully mobile-friendly.

---

## 1. Mobile Bottom Navigation Bar

### Problem
The only navigation is a left sidebar (`Sidebar collapsible="icon"` in `_app.tsx`). On screens below `md` (768px), this collapses to icons which teachers find confusing.

### Solution — New Component: `src/components/layout/mobile-nav.tsx`

**What it is:** A fixed bottom bar with 4 icon + label tabs, visible only on mobile.

**Tabs to include:**

| Tab | Route | Icon |
|---|---|---|
| Dashboard | `/` | `LayoutDashboard` |
| Classes | `/class/8` | `GraduationCap` |
| Attendance | `/attendance` | `ScanFace` |
| Mood | `/mood` | `Smile` |

**Key implementation details:**
- Use `className="fixed bottom-0 left-0 right-0 md:hidden"` so it only shows on mobile
- Use `useRouterState` (same pattern as line 68 in `_app.tsx`) to detect active route and highlight the correct tab
- Add `pb-4` or `env(safe-area-inset-bottom)` padding for phones with home indicator bars (iPhone etc.)
- Style with `bg-background/80 backdrop-blur-md border-t border-border` for frosted glass look
- Each tab item: icon on top, small label below, `active:scale-95` for tap feedback

**Where to wire it up — `src/routes/_app.tsx`:**
1. Import `<MobileNav />` and place it inside `AppLayout()` after the closing `</div>` of the main content area
2. Add `pb-20 md:pb-0` to the `<main>` element so page content does not hide behind the bottom bar

```
AppLayout structure after fix:
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />               ← desktop only (hidden on mobile)
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>
      </div>
    </div>
    <MobileNav />                  ← NEW: only shows on mobile
  </SidebarProvider>
```

---

## 2. Hide Sidebar on Mobile

### Problem
Even when collapsed, the sidebar still takes up horizontal space on mobile, shrinking the main content area.

### Solution
In `src/routes/_app.tsx` inside the `<AppSidebar>` component (line 75), change the Sidebar `collapsible` prop to use `"offcanvas"` on mobile vs `"icon"` on desktop.

**Option A (Simple):** Wrap `<AppSidebar />` in a `<div className="hidden md:block">` so the sidebar is completely hidden on mobile and only the bottom nav is used.

**Option B (Better UX):** Use `collapsible="offcanvas"` which slides the sidebar in as a drawer when the trigger is tapped — good for advanced navigation like accessing "Promote Students" on mobile.

Recommended: **Option A** first, **Option B** as a follow-up.

---

## 3. Student Profile — Action Buttons Overflow Fix

### File: `src/routes/_app/student.$studentId.tsx`
### Current problem (lines 181–191)

The three action buttons (`Scan Face`, `Save`, `Delete`) are inside the `CardHeader` in a `flex flex-wrap gap-2` row. On small screens they wrap and overlap with the 80×80px avatar, creating a broken layout.

### Fix Plan

Move the action buttons OUT of the `CardHeader` and into a new **sticky footer strip** at the bottom of the form card:

**New layout inside the Card:**
- `CardHeader` → only the avatar + name + class/gender (clean, no buttons)
- `CardContent` → all form fields as before
- New `CardFooter` → action buttons in a responsive flex row

**Button responsiveness:**
- On mobile (`< md`): each button full-width, stacked vertically with `flex flex-col gap-2 w-full`
- On desktop (`md+`): buttons inline horizontally `md:flex-row md:w-auto`

**Sticky positioning (optional):** Add `sticky bottom-0 bg-card border-t pt-3 pb-3` to the footer so the Save button is always visible without scrolling to the bottom.

---

## 4. Attendance Report — Table Horizontal Scroll

### File: `src/routes/_app/attendance.$classId.tsx`
### Current problem (line 66)

The `<Table>` component has no scroll wrapper. On mobile, the Roll / Name / Status columns get squeezed and clipped.

### Fix Plan

Wrap the `<Table>` in a scroll container div:

```
<div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
  <Table>
    ...
  </Table>
</div>
```

The negative margin trick (`-mx-4 px-4`) makes the scroll area go edge-to-edge on mobile without breaking the desktop card padding. This is a CSS technique — no new packages needed.

---

## 5. Back Button — Touch Target Fix

### Files
- `src/routes/_app/student.$studentId.tsx` — lines 158–167
- `src/routes/_app/students.$classId.$gender.tsx` — lines 68–74

### Current problem
Back navigation is a tiny `<Link>` with `text-xs text-muted-foreground hover:underline`. The tap target is about 16px tall — far below the recommended 44px minimum for touch.

### Fix Plan

Replace all back links with a proper `<Button variant="ghost" size="sm">` wrapping the `<Link>` using `asChild`:

**Before:**
```
<Link className="text-xs text-muted-foreground hover:underline">← Back to list</Link>
```

**After pattern:**
```
<Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
  <Link to="...">
    <ChevronLeft className="h-4 w-4 mr-1" />
    Back to Class {classId}
  </Link>
</Button>
```

Import `ChevronLeft` from `lucide-react` (already installed). The `Button` component guarantees the 44px height touch target automatically via its default padding.

---

## 6. Dashboard Attendance Cards — Tap Feedback

### File: `src/routes/_app/index.tsx` — lines 84–96

### Current state
Attendance class cards have `hover:-translate-y-0.5 hover:shadow-elegant` — this only works on desktop with a mouse hover. On mobile there is no visual feedback when tapping.

### Fix
Add `active:scale-95 transition-transform` to the `<Link>` card. This gives an instant "press" animation when a teacher taps the card on their phone.

---

## 7. Swipe Gestures on Student List

### File: `src/routes/_app/students.$classId.$gender.tsx`

### Idea
On mobile, swiping a student card to the left reveals quick action buttons (Edit, Delete) without needing to open the full profile page. This is a native mobile UX pattern.

### How to implement
- Use the browser's `touchstart` / `touchmove` / `touchend` events to detect swipe direction and distance
- On left swipe > 60px: reveal a colored action strip (`bg-destructive` Delete button and `bg-primary` Edit button) behind the card
- On right swipe or tap elsewhere: snap back

**No extra package needed** — implement with native touch events and CSS `transform: translateX()` controlled by a `useState` offset.

---

## 8. Pull-to-Refresh on Student List

### File: `src/routes/_app/students.$classId.$gender.tsx`

### Idea
On mobile, pulling down on the student list triggers a data refresh from Firestore. Standard mobile app behavior.

### How to implement
- Detect `touchstart` at the top of the scroll container (scrollTop === 0)
- Track pull distance with `touchmove`
- If pulled > 80px, show a spinner and call `queryClient.invalidateQueries(studentsKey(isDemoMode))`
- Snap back with a CSS transition on `touchend`

This uses the existing `useQueryClient()` pattern already present in `use-students.ts`.

---

## Files Summary

| Action | File |
|---|---|
| CREATE | `src/components/layout/mobile-nav.tsx` |
| MODIFY | `src/routes/_app.tsx` |
| MODIFY | `src/routes/_app/student.$studentId.tsx` |
| MODIFY | `src/routes/_app/attendance.$classId.tsx` |
| MODIFY | `src/routes/_app/students.$classId.$gender.tsx` |
| MODIFY | `src/routes/_app/index.tsx` |
