# 🚀 Implemented Features
**Date:** 21 May 2026
**App:** Rural Student Portal (GHS Kotabagi)

Here is a summary of all the foundational changes, UI refactoring, and critical bug fixes implemented on 21 May 2026:

## 🛠️ Infrastructure & Environment
1. **Package Manager Migration**: Successfully migrated the project from `npm` to `bun` for faster builds and dependencies management.
2. **Git Editor Fix**: Provided configurations to bypass `vi` on Windows by setting `core.editor` to `code --wait` and using `git commit -m`.

## 🎨 UI/UX Component Refactoring (Phase 7 Migration)
3. **Shared UI Components**: Extracted and integrated reusable, consistent UI components across the application to slim down route files and avoid spaghetti code.
   - Built and integrated `PageHeader` across all main pages.
   - Built and integrated `StatTile` for dashboard and report statistics.
   - Built and integrated `StatusBadge` for consistent present/absent/muted pill indicators.
4. **Codebase Restructuring**: Cleaned up massive route files (like `student.$studentId.tsx` and `attendance.$classId.tsx`) by moving feature-specific UI into dedicated folders (`components/common/` and `components/students/`).

## 🐛 10 Critical Bug Fixes Resolved
5. **Bug 1 & 2 (Attendance Duplicate Writes)**: Fixed stale closure issues with `markedRef` and implemented cross-session database guards. The scanner now queries Firestore on mount to populate already-marked students, preventing duplicate entries even if the page refreshes.
6. **Bug 3 & 4 (Inflated Dashboard Counts)**: Fixed dashboard data inflation by using `Set` deduplication when counting present students.
7. **Bug 5 (Stale Date Overnight)**: Fixed the dashboard date rolling over by moving `new Date()` computation inside the scanner's interval tick instead of relying on a static variable.
8. **Bug 6 (Face API Heavy Loading)**: Optimized Face API payload size over slow networks by splitting the loaders. `getAttendanceFaceApi()` now loads only 3 models, and `getMoodFaceApi()` loads 5 models strictly when required.
9. **Bug 7 (Voice Command Stale Closure)**: Wrapped `handleIntent` inside `_app.tsx` with `useCallback` to ensure the voice router always has the latest app context.
10. **Bug 8 (Duplicate Roll Number Validation)**: Implemented robust validation inside the student profile form. It checks the entire class for an existing roll number (excluding the current student) before saving.
11. **Bug 9 (Theme Flash on Load)**: Eliminated the dark/light mode flicker on initial page load by using a synchronous lazy initializer in the `useState` hook inside `theme-context.tsx`.
12. **Bug 10 (PDF Date Guard)**: Fixed PDF exports displaying incorrect day records by adding defensive `date` filtering (`!r.date || r.date === date`) directly in `pdf.ts`.
