# F14: Dynamic Holiday Integration (Calendarific) — Implementation Plan
**Date:** 28 May 2026
**Feature Code:** F14
**Effort:** Small | **Impact:** High

---

## 1. What We Are Building

A secure, high-performance integration with the **Calendarific API** to fetch and manage Indian national holidays and festivals, combining them seamlessly with our existing manual school-specific calendar events.

Instead of making live API requests from every single student or teacher device (which would leak the API key, trigger rate limits, and slow down page loads), we are building an **Admin-Controlled Firestore Sync**:
1. **API Key Security**: The API key is stored safely in an environment variable (`VITE_CALENDARIFIC_API_KEY`).
2. **One-Click Sync**: The Admin can click "Sync Holidays from API" on the School Calendar page.
3. **Data Caching**: Holidays are fetched once for the selected year and written directly into the `school_calendar` Firestore collection.
4. **App-Wide Reusability**: Once cached in Firestore, any component or page (Notices, Student/Teacher Dashboard, Attendance) can access the holiday data via our standard hooks with **zero** network overhead or rate-limiting risk.

---

## 2. What is Required From Your Side

To run this integration, you need to add your Calendarific API Key to the project's environment variables:
1. Create (or open) the `.env` or `.env.local` file in the root of the project (`e:\rural-student-portal`).
2. Add the following line:
   ```env
   VITE_CALENDARIFIC_API_KEY=your_actual_api_key_here
   ```
*(Replace `your_actual_api_key_here` with the token you obtained from the Calendarific dashboard).*

---

## 3. Data Integration & Firestore Schema

Because the Calendarific holidays will be stored directly in the `school_calendar` collection, they will automatically match our existing schema:

```typescript
interface CalendarEntry {
  date: string;          // "yyyy-MM-dd" (used as Firestore Document ID)
  type: "holiday";       // All Calendarific holidays are imported as type "holiday"
  label: string;         // Holiday/Festival name (e.g. "Diwali", "Republic Day")
  createdBy: string;     // Set to "calendarific_api" (to distinguish from manual entries)
  createdAt: Timestamp;  // Firebase server timestamp
  isSystem?: boolean;    // Flagged as true so we know it was auto-imported
}
```

### Why this design is secure and non-breaking:
* **Zero code changes to attendance % logic**: Because the imported days are marked as `type: "holiday"`, the existing helper `getWorkingDaysInRange` will instantly and automatically exclude these dates from attendance denominators.
* **Admin override**: Since they are stored as standard documents, the Admin can edit the labels or delete imported holidays just like any manually added event.
* **Offline support**: Firestore caches these documents locally, allowing the calendar data to be readable offline by students and teachers.

---

## 4. File-by-File Change Plan

### A. Environment Configuration (`.env`)
* **Task**: Add `VITE_CALENDARIFIC_API_KEY`.

### B. Calendarific Service API client (`src/services/calendarific.ts` - *New*)
* **Task**: Create a clean service file to fetch holidays for the Indian region (`country=IN`).
* **Logic**:
  ```typescript
  // Fetch from: https://calendarific.com/api/v2/holidays?api_key=KEY&country=IN&year=YEAR
  // Filters out duplicate dates (retaining national/major observances)
  ```

### C. Admin UI Integration (`src/routes/_app/calendar.tsx`)
* **Task**: Add a "Sync Holidays" action button next to the month navigation.
* **Sync Dialog**:
  - Opens a dialog where the Admin selects the target year (defaults to the current year, e.g., 2026).
  - Fetches and previews the holidays from the API in real time.
  - On "Confirm", performs a Firestore batch write to save all selected holidays to the `school_calendar` collection.
  - Automatically invalidates React Query calendar caches to update the view instantly.

---

## 5. Definition of Done & Safety Guardrails

- [ ] **No API Key Leakage**: The Calendarific API key is only read via Vite environment variables and is never hardcoded.
- [ ] **India-Specific API Data**: The API request explicitly queries `country=IN` to fetch Indian national, regional, and religious holidays.
- [ ] **Batch Writes Used**: Saves all fetched holidays in a single Firestore batch operation to keep operations atomic and clean.
- [ ] **Admin Control**: Only users with the `admin` role can trigger the sync dialog.
- [ ] **No Breakages**:
  - All existing manually entered events (exams, parent-teacher meets) remain unaffected.
  - The attendance denominator correctly ignores the new holiday dates.
  - Real-time page navigation and mobile views are not affected.
