# 🚀 Implemented Features
**Date:** 28 May 2026
**App:** Rural Student Portal (GHS Kotabagi)

---

## 📅 Dynamic Holiday Integration (Calendarific API)

### 1. Secure API Key & Environment Integration
* **What**: Integrated the Calendarific API key into the project's environment variables.
* **How**: Stored the key as `VITE_CALENDARIFIC_API_KEY` in the local [.env](file:///e:/rural-student-portal/.env) file. Added explicit rules to [.gitignore](file:///e:/rural-student-portal/.gitignore) (`.env`, `.env.local`, `.env.*.local`) to ensure credentials are never pushed to the Git repository. The key is accessed securely on the client side using Vite's `import.meta.env` system.

### 2. Timezone-Safe Date Parsing
* **What**: Resolved a date-shifting issue where holidays fetched from the API (such as Bakrid) appeared on the previous day.
* **How**: Switched from splitting the UTC-based `h.date.iso` string (which suffers from timezone offsets) to directly building local date strings in `yyyy-MM-dd` format using the integer fields (`year`, `month`, `day`) from Calendarific's `h.date.datetime` object. This ensures holidays align with local Indian Standard Time (IST) on the calendar.

### 3. Holiday Deduplication & Label Merging
* **What**: Fixed a React console warning about duplicate keys when multiple regional or religious holidays fell on the exact same date.
* **How**: Grouped fetched holidays by date before rendering them in the dialog. If two holidays coincide (e.g. national holidays overlapping with regional observances), their names are combined into a single entry (e.g., `"Diwali / Laxmi Puja"`). This:
  - Consolidates the UI list into one checkbox per day.
  - Generates unique React list rendering keys (`key={`${dateStr}-${index}`}`).
  - Prevents Firestore document overwrite clashes when writing batch commits.

### 4. Firestore Atomic Batch Operations
* **What**: Synced the selected holidays to the database securely and efficiently.
* **How**: Utilized Firestore's `writeBatch` utility to group all document sets into a single atomic write transaction. This avoids individual network request overhead and saves Firestore query allocations. After a successful sync, React Query's cache is invalidated specifically for all affected months using `queryClient.invalidateQueries({ queryKey: calendarMonthKey(monthStr) })`, updating the calendar view instantly.

### 5. Interactive Saturdays & Sundays (UI Override)
* **What**: Enabled marking holidays or special events on weekends, which were previously disabled.
* **How**:
  - Removed the `disabled` property from Saturday and Sunday cells on the calendar grid, making them interactive cursor pointers with hover states.
  - Saturdays are styled in a custom light yellow layout (`bg-yellow-50/60`, `border-yellow-100/60`, `text-yellow-800` in light mode; matching dark mode styles) to identify them as weekend **Half Days**.
  - Added unique tooltips (e.g., *"Saturday (Half Day) — click to mark"*) and separated the legend under the calendar grid to show **Sunday (Weekend)** and **Saturday (Half Day)** independently.
  - Since Saturday/Sunday calendar documents are now editable, admins can easily resolve regional date variations (like moving a holiday from the 27th to the 28th) using simple click-and-save manual overrides.

**Files Created:** `src/services/calendarific.ts`  
**Files Modified:** `src/routes/_app/calendar.tsx`, `src/lib/types.ts`, `.gitignore`  
