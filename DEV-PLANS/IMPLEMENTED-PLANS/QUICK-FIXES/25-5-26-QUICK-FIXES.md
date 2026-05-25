# Quick Fixes — 25 May 2026

Minor changes and small fixes made during today's session.

---

- **Face Scan Guard on Student Save:** Blocked saving a student profile if no face has been scanned yet. Added a clear error toast and an amber warning message below the Face Scan button.
  - File: `src/routes/_app/student.$studentId.tsx`

- **Save Button Dirty State:** The "Save Changes" button on the student profile is now disabled until the teacher actually makes a change. Uses a `JSON.stringify` comparison of the current state vs. the original database record.
  - File: `src/routes/_app/student.$studentId.tsx`

- **Performance Fixes:** Fixed 4 React rendering issues causing sluggish page navigation (Header hydration mismatch, `key={pathname}` full unmounts, query refetch spam, no stale cache time).
  - Files: `src/routes/_app.tsx`, `src/router.tsx`

- **IDEAS-AND-BUGS.txt created:** A plain-text scratchpad added at `DEV-PLANS/IDEAS-AND-BUGS.txt` for the user to dump raw ideas and bugs without formatting.

- **Universal Toaster Unification:** Upgraded `src/components/ui/sonner.tsx` to enforce a global `2500ms` auto-dismiss duration on all toasts. Wired in the custom `useTheme` hook so toasts correctly reflect the app's dark/light mode. No legacy toast libraries existed, so no cleanup was needed. The `<Toaster />` in `__root.tsx` was already correctly placed and required no changes.

