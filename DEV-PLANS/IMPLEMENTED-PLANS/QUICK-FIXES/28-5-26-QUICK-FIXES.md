# Quick Fixes — 28 May 2026

---

- **Firestore Listener Keys Refactoring (Stale Realtime Data Fix):**
  - Removed the unstable `key` reference array from the dependency array of the `useEffect` hooks in both `src/hooks/use-notices.ts` and `src/hooks/use-students.ts`.
  - This prevents the Firestore `onSnapshot` listener from being torn down and re-registered on every single render. This fixed a critical issue where Firestore's IndexedDB offline persistence was serving stale cached data and ignoring live updates on page refreshes.

- **Teacher Notice Target Class Restrictions:**
  - Implemented access control rules preventing teachers with specific class assignments from posting notices to classes they do not teach, or to the entire school ("all").
  - Restricted the dropdown selection in the notice posting UI (`src/routes/_app/notices.tsx`) and added validation guards in the Firestore notice mutation `useAddNotice` (`src/hooks/use-notices.ts`).

- **Student Profile Save Face Scan Guard Removal (UX Fix):**
  - Removed the validation guard in `src/routes/_app/student.$studentId.tsx` that blocked saving a student profile when `faceDescriptor` was missing.
  - Allowed teachers to save a student's basic profile details (name, roll, etc.) first, and perform the face scan at a later time when the student is available.
  - Updated the UI indicator from a blocking error warning to a status message: *"⚠️ Face scan pending. Required for AI face attendance."*

- **Student Profile View/Edit Toggle and Premium Visual Redesign (UX Fix):**
  - Replaced the direct inline-editing inputs on [student.$studentId.tsx](file:///e:/rural-student-portal/src/routes/_app/student.$studentId.tsx) with a clean, read-only profile layout.
  - Introduced `isEditing` state that defaults to `false` for existing students and `true` for new student creation.
  - Designed a high-fidelity visual layout for View Mode, complete with gender-themed card headers (gradient overlays), clean informational grid segments, disabled document/custom-field edits, and a quick-action WhatsApp messaging link for parent contacts.
  - Added "Edit Profile", "Save Changes", and "Cancel Edit" actions. Cancelling an edit resets the profile state back to the original values fetched from the server.
  - Capturing a face descriptor automatically enters Edit Mode and prompts the user to save changes.

- **Mobile Navigation Drawer Auto-Close Bug Fix:**
  - Resolved an issue in [src/routes/_app.tsx](file:///e:/rural-student-portal/src/routes/_app.tsx) where clicking navigation links from the mobile sidebar (hamburger menu drawer) did not close the drawer.
  - Added a `useEffect` hook listening to path change events (`pathname`) to automatically close the mobile sidebar when the user navigates.
  - Added `onClick` event delegation handlers on `<SidebarContent>` and `<SidebarFooter>` that close the mobile sidebar upon any navigation action or modal trigger.

