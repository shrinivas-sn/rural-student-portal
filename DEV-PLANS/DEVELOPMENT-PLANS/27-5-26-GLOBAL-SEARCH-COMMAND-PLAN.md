# 27-5-26 — Smart Command Center Search Plan
## (Personalized dynamic search box with synonym matching)

---

## Problem Being Solved

### Current State (Basic):
1. **Student-Only Search**: The search bar only matches student names and roll numbers. It cannot search notices, navigate to pages, or execute dashboard actions.
2. **Keyboard Shortcut Clutter**: The `Ctrl+K` / `Cmd+K` keyboard shortcut is active, which is not required and conflicts with default browser key bindings in some operating systems.
3. **No Synonym Matching**: Searching for terms like *"sheets"*, *"camera"*, or *"news"* yields zero results since it relies on exact string matches of titles/names.

### Goal:
- Rebuild the search dialog into a complete **Command Center**.
- Remove the `Ctrl+K` / `Cmd+K` keyboard listener entirely.
- Add support for searching cached notices, pages, and system actions.
- Incorporate synonym mapping (e.g. *"download"* or *"charts"* matches the Reports page) to make search error-proof and user-centric.

---

## What Gets Removed

### Logic to REMOVE:
- Remove the `useEffect` keydown event listener for `k` + `ctrlKey`/`metaKey` in `src/components/layout/global-search.tsx`.
- Remove `" (Ctrl+K)"` text helper from the header search bar placeholder in `src/routes/_app.tsx`.

---

## What Gets Built

### 1. Rebuild component: `src/components/layout/global-search.tsx`
Modify the component to fetch both `useStudents` and `useNotices` in memory:
- **Categories (Command Groups)**:
  - **Students**: Searches by name, class, roll number, and gender.
  - **Notices**: Searches cached notice board titles and bodies.
  - **Navigation**: Searchable links to pages: Dashboard, Attendance, Mood, Reports, Notices.
  - **System Actions**: Admin functions (like opening the Promote Students dialog or signing out).
- **Metadata Synonym Keywords**:
  Assign rich keyword strings in the `value` prop of `CommandItem` objects:
  - *Attendance Page*: `"page go open attendance camera face scan register roll call"`
  - *Reports Page*: `"page go open reports pdf download sheets charts analytics"`
  - *Notices Page*: `"page go open notices news board announcements alerts"`
  - *Dashboard*: `"page go open dashboard home main"`
  - *Promote Action*: `"action promote students upgrade class"`
  - *Sign Out Action*: `"action sign out logout exit"`

---

## Build Order

1. **Modify** `src/components/layout/global-search.tsx` to:
   - Import `useNotices` from `src/hooks/use-notices`.
   - Remove the `keydown` listener (`Ctrl+K` trigger).
   - Expand the dialog list with `CommandGroup` items for Navigation, Notices, and System Actions.
   - Configure synonym keywords on the `value` attribute of all searchable items.
2. **Update** `src/routes/_app.tsx` to remove the `(Ctrl+K)` suffix from the header search placeholder input.

---

## Impact on Recruiter / Demo Modes
- The search utilizes loaded caches from React Query. It is fully client-side and dynamically routes pages using the current route context (preserving sandbox parameters like `?mode=recruiter`).

---

## Firebase Storage Impact
- **Zero storage impact.** All search lookups and metadata fuzzy filtering are performed locally in the browser memory using existing caches.

---
