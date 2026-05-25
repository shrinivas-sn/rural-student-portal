## Goal
Fix two small UX issues with the staff sidebar without touching any other logic:
1. On desktop, clicking the trigger currently leaves a narrow icon-only rail visible. The user wants it to fully close (no icons remaining).
2. The current trigger uses a side-panel glyph. The user wants a classic 3-line hamburger icon.

## Changes

### 1. `src/routes/_app.tsx` (one line)
Change the `Sidebar` collapsible mode from `"icon"` to `"offcanvas"`:

```tsx
<Sidebar collapsible="offcanvas">
```

Effect: on desktop, collapsing now slides the sidebar fully off-screen instead of shrinking to an icon rail. The existing `SidebarTrigger` already lives in the header (line 514), outside the sidebar, so it stays visible and can re-open it. Mobile behavior (Sheet drawer) is unchanged.

### 2. `src/components/ui/sidebar.tsx` (icon swap)
Replace the `PanelLeft` icon used inside `SidebarTrigger` with Lucide's `Menu` (the standard 3-line hamburger):

- Change the import `PanelLeft` → `Menu`
- Change `<PanelLeft />` → `<Menu />` inside the `SidebarTrigger` component

No other component reads `PanelLeft` from this file, so this is fully isolated.

## What is NOT changed
- All sidebar contents, route links, groups, and active-state logic stay identical.
- `AppSidebar`, navigation items, role checks, mobile bottom nav, and the student portal sidebar are untouched.
- Mobile behavior (the sidebar opening as a Sheet) is preserved by `offcanvas` mode.
- No new dependencies.

## Verification
- Desktop: clicking the hamburger in the header fully hides the sidebar (no leftover icon rail); clicking again brings it back.
- The trigger button now shows a 3-line hamburger icon.
- Mobile: hamburger still opens the slide-in drawer as before.
- Existing runtime hydration warning in the header is unrelated to this change and not addressed here.
