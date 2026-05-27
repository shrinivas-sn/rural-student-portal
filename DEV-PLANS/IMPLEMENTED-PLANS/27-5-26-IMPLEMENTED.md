# 🚀 Implemented Features
**Date:** 27 May 2026
**App:** Rural Student Portal (GHS Kotabagi)

---

## 🛠️ Codebase Audit & Performance Fixes

1. **Optimized Single-Student Attendance Fetching**: Replaced the class-wide `useAttendanceForMonth("_all", month)` fetch in the student history view with the student-specific `useStudentAttendanceForMonthStaff(studentId, month)` hook to minimize bandwidth usage.
2. **Firestore Batched Sandbox Resets**: Refactored `handleResetSandbox` in the staff portal to delete and re-seed database documents using `writeBatch` in chunks of 400 operations, resolving sequential write timeouts.
3. **Circular Dependencies Untangled**: Moved `getWorkingDaysInRange` into a new utility file `calendar-utils.ts` and refactored `attendance-utils.ts` to load from this utility instead of the React hook.
4. **Duplicate Hook Deletion**: Merged browser network listeners by deleting the duplicate `use-is-online.ts` hook and migrating all imports to the standard `useOnlineStatus` hook.
5. **Standardized Notice Cache Patterns**: Updated notices fetching hooks to query initially via `getDocs` to populate the TanStack Query cache, handling offline connection errors gracefully.
6. **Graceful Error Recovery in Auth Flow**: Exposed query failures in `fetchMyAssignedClasses` and added a try-catch-finally guard around the auth state change handler to ensure the app never hangs on a blank loading screen.
7. **Autoplay Safe-Guards**: Wrapped video playback inside the camera-based mood analyzer in a try-catch block to handle browser autoplay block exceptions.
8. **Credentials Isolation**: Moved Cloudinary and Firebase credentials to use Vite environment variables (`import.meta.env`) with default fallbacks to preserve instant local setup.
9. **Safari Private Tab Safeguard**: Wrapped `sessionStorage` actions in student authentication in try-catch guards to protect against incognito-mode storage blocks.

**Files Created:** `src/lib/calendar-utils.ts`  
**Files Modified:** `src/components/students/attendance-history.tsx`, `src/routes/_app/staff.tsx`, `src/lib/attendance-utils.ts`, `src/hooks/use-school-calendar.ts`, `src/hooks/use-notices.ts`, `src/hooks/use-student-data.ts`, `src/hooks/use-class-assignments.ts`, `src/contexts/auth-context.tsx`, `src/routes/_app.tsx`, `src/components/mood/mood-monitor.tsx`, `src/lib/cloudinary.ts`, `src/lib/firebase.ts`, `src/contexts/student-auth-context.tsx`  
**Files Deleted:** `src/hooks/use-is-online.ts`  

---

## 🎤 Conversational Voice Agent ("Hey Agent")

10. **Zero-Dependency Fuzzy Matcher**: Built a client-side name resolver in `fuzzy-match.ts` combining Levenshtein distance calculations and prefix substring matches to match spoken names against students.
11. **Continuous & Wake Word Processing**: Upgraded the SpeechRecognition engine to operate in continuous background mode, only matching voice commands prefixed with *"Hey Agent"* or *"Agent"*.
12. **Personalized Greetings**: Programmed the voice agent to greet teachers using their actual logged-in display name (e.g. *"Yes, Ramesh. How can I help you?"*).
13. **Page-Level Context Actions**: Built an event listener registry `registerVoiceListener` enabling pages to capture spoken intents:
    - *"Mark [Name] absent"* -> Deletes today's presence record in Firestore.
    - *"Mark [Name] present"* -> Creates a new presence record in Firestore.
    - *"Is [Name] present?"* -> Queries the local cache and speaks the student's status.
    - *"Who is missing?"* -> Speaks the names of unmarked students.
    - *"Finish scanning"* -> Triggers the final absentee list modal.
14. **Phonetic Speech synthesis**: Configured `window.speechSynthesis` with Indian-English (`en-IN`) voice mapping and slowed speed rates for clear classroom playback.

**Files Created:** `src/lib/fuzzy-match.ts`  
**Files Modified:** `src/hooks/use-voice-command.ts`, `src/components/attendance/attendance-scanner.tsx`, `src/routes/_app.tsx`  

---

## 🔍 Smart Command Center Search

15. **Synonym Search Integration**: Rebuilt the search dialog to support searching through Navigation links, System Actions, and Student lists.
16. **Synonym Matching**: Implemented keyword synonym descriptors on search values (e.g. typing *"pdf"*, *"sheets"*, or *"download"* matches the Reports page).
17. **Shortcut Cleanup**: Removed the `Ctrl+K` / `Cmd+K` keyboard event listeners and clean-up placeholder helper text in the header.
18. **Decoupled Dialog Triggers**: Added custom DOM event listeners (`trigger-promote-dialog`, `trigger-tour-dialog`) in `AppSidebar` to allow the search box to trigger layout dialogs cleanly without state nesting.

**Files Modified:** `src/components/layout/global-search.tsx`, `src/routes/_app.tsx`  
