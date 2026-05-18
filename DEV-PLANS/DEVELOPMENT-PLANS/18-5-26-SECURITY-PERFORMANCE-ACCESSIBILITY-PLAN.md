# 🔒 Security, Performance & Accessibility Plan
**Category:** Security + Performance Optimization + Accessibility & Language  
**Priority:** 🟠 High (Security) · 🟡 Medium (Performance) · 🟢 Long-term (Accessibility)

---

## SECTION A — Security & Authentication

---

### A1. Auto Sign-Out After Inactivity

**Problem:** Teachers in rural schools often share devices (tablets, phones). If a teacher leaves the app open and walks away, another person could access student data without signing in.

**Solution:** Auto sign-out the user after 15–30 minutes of no interaction.

**How to implement:**

**File:** `src/contexts/auth-context.tsx`

- Track last activity time using `Date.now()` stored in a `useRef`
- Listen to user events: `mousemove`, `keydown`, `touchstart`, `click` — on any event, reset the timer
- Use a `setInterval` that checks every 60 seconds if `Date.now() - lastActivity > 15 * 60 * 1000`
- If timed out: call `signOut()` and show a Sonner toast: `"You were signed out due to inactivity"`
- Clean up the interval and event listeners in the `useEffect` cleanup

**Config option:** Make the timeout duration a constant at the top of the file (e.g., `const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000`) so it's easy to adjust later.

---

### A2. Role-Based Access Control (RBAC)

**Problem:** Currently there are only two states: signed in (full access) or demo mode (read-only). There is no distinction between a principal and a regular teacher.

**Proposed roles:**

| Role | Permissions |
|---|---|
| `principal` | Full access — add/delete students, promote students, post notices, view all data |
| `teacher` | Can mark attendance, view student profiles, add students — cannot delete or promote |
| `demo` | Read-only access to demo data, cannot write anything |

**How to implement:**

**Firestore structure:**
```
Collection: "user_roles"
Document ID: user.uid
Fields:
  - role: "principal" | "teacher"
  - displayName: string
  - assignedClass: "8" | "9" | "10" | "all"   ← optional: limit teacher to one class
```

**File:** `src/contexts/auth-context.tsx`
- After sign-in, fetch the user's role document from Firestore: `doc(db, "user_roles", user.uid)`
- Expose `role` from the auth context alongside `user` and `isDemoMode`
- Replace all `isDemoMode` checks for "admin-only" actions (like delete, promote) with `role !== "principal"` checks

**Files to update:**
- `src/routes/_app.tsx` — hide "Promote Students" button unless `role === "principal"`
- `src/routes/_app/student.$studentId.tsx` — hide Delete button unless `role === "principal"`
- `src/routes/_app/notices.tsx` — hide notice creation form unless `role !== "demo"`

---

### A3. Protect Sensitive Student Data Display

**Problem:** When in demo mode, the app shows fake data. But real student data (names, photos, DOB) is visible to anyone with a link if there's no auth check on individual pages.

**Solution:** Add a route-level auth guard:

**File:** `src/routes/_app.tsx`
- In the `AppLayout` function, check if the user is in demo mode or signed in
- If neither (i.e., somehow accessing the app without going through auth flow), redirect to `/` and show the sign-in dialog

This is a simple defensive check, not a full rebuild of the auth system.

---

## SECTION B — Performance Optimization

---

### B1. Lazy Load face-api.js Models

**Problem:** The face recognition AI models (`face-api.js`) are large binary files (several MB). They appear to load when the app starts rather than only when needed, slowing down initial load for every page.

**File:** `src/lib/face-api.ts`

**Current behavior:** Models are likely initialized early (possibly on app startup or when `_app.tsx` mounts).

**Fix:**
- Ensure the model loading function in `face-api.ts` is only called from inside the `AttendanceScanner` and `MoodMonitor` components — specifically inside a `useEffect` that runs only when those components mount
- Add a `modelsLoaded` state + a loading spinner UI inside those components while models download
- This ensures teachers browsing the Dashboard or student profiles never download the AI model files

---

### B2. Student Photo — Thumbnail vs Full Size

**Problem:** Student profile photos uploaded via Cloudinary are served full-size everywhere — including in list views that only show a 40×40px avatar. This wastes bandwidth (important in rural areas with slow internet).

**File:** `src/lib/cloudinary.ts`

**Cloudinary supports URL-based transformations. Fix:**
- Create a helper function `getThumbnailUrl(url: string): string` that takes a Cloudinary URL and inserts resize parameters: `w_80,h_80,c_fill,q_auto`
- Example: `https://res.cloudinary.com/.../upload/image.jpg` → `https://res.cloudinary.com/.../upload/w_80,h_80,c_fill,q_auto/image.jpg`

**Where to use `getThumbnailUrl`:**
- `students.$classId.$gender.tsx` — the `<AvatarImage src={...}>` in the student cards list
- `index.tsx` — if student avatars are ever shown on the dashboard

**Use full-size URL only on:** `student.$studentId.tsx` profile page header avatar

---

### B3. Progressive Web App (PWA) — Offline Support

**Why critical for rural schools:** Internet connectivity can be unreliable. A PWA allows teachers to:
- Open the app offline and see cached student data
- Mark attendance offline — syncs to Firestore when internet returns
- Install the app as a home screen icon (no app store needed)

**How to implement:**

**Step 1: Add a Service Worker**
- Install `vite-plugin-pwa` as a dev dependency
- Configure it in `vite.config.ts` to cache: the app shell, student list, and Cloudinary images

**Step 2: Configure the Web App Manifest**
- Name: "GHS Kotabagi Portal"
- Short name: "GHS Portal"
- Icons: use existing `/images/app-logo.png` (provide multiple sizes)
- Theme color: use the primary purple from `styles.css`
- Display: `"standalone"` (looks like a native app)

**Step 3: Offline data strategy**
- Firestore already has built-in offline persistence via `enableIndexedDbPersistence()` — enable this in `src/lib/firebase.ts`
- This makes all existing `useStudents()` and attendance queries work offline automatically using IndexedDB cache

**Step 4: "Install App" prompt**
- Listen to the `beforeinstallprompt` browser event
- Show a subtle banner at the top: "Add to Home Screen for faster access" with an "Install" button
- Store `dismissed: true` in `localStorage` if the user closes it

**Files to create/edit:**
- `vite.config.ts` — add PWA plugin
- `src/lib/firebase.ts` — enable offline persistence
- `src/components/layout/install-pwa-banner.tsx` — NEW file for the install prompt UI
- `src/routes/_app.tsx` — add `<InstallPwaBanner />` at the top of the layout

---

### B4. TanStack Query Stale Time Tuning

**File:** `src/hooks/use-students.ts`

**Current:** `useStudents()` has `staleTime: Infinity` (line 62) which means data is never refetched in the background. This is intentional because of the `onSnapshot` realtime listener. ✅ This is correct.

**However:** `useAttendanceForDate()` (line 157) has no `staleTime` set, so it defaults to 0 — meaning every re-render or re-focus triggers a refetch. For historical dates (anything before today), attendance data never changes. 

**Fix:** In `useAttendanceForDate`, set `staleTime: Infinity` for dates before today:
```
staleTime: date < format(new Date(), "yyyy-MM-dd") ? Infinity : 0
```
This avoids unnecessary Firestore reads for past dates, saving Firebase quota.

---

## SECTION C — Accessibility & Language

---

### C1. Keyboard Navigation

**Problem:** Not all interactive elements may be accessible by keyboard (Tab key navigation, Enter/Space to activate). This affects teachers who use external keyboards with tablets.

**What to audit and fix:**

| Element | Check |
|---|---|
| All `<Button>` components | Already handle keyboard via ShadCN — ✅ |
| Custom card links (`<Link>` wrapping `<Card>`) | Need `role="link"` and visible focus ring — check each one |
| Voice command mic button | Ensure it has `aria-label="Toggle voice command"` |
| Theme toggle button | Ensure it has `aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}` |
| Attendance table rows | Add `tabIndex={0}` and keyboard navigation if rows become interactive |
| Mobile nav tabs | Each tab needs `aria-label` and `aria-current="page"` for active tab |

**Global fix in `styles.css`:** Ensure the Tailwind `ring` focus style is visible:
```css
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
```

---

### C2. Screen Reader Improvements

**Key aria attributes missing across the app:**

- **Header school logo image:** Add `alt="GHS Kotabagi School Logo"` (currently has generic alt)
- **Attendance status badges:** Add `aria-label="Present"` or `aria-label="Absent"` to the `<Badge>` components in the attendance table
- **Loading states:** When skeleton loaders are shown, add `aria-busy="true"` and `aria-label="Loading student data"` to the skeleton container
- **Chart components (recharts):** Add an `aria-label` description to the chart containers and hidden text summaries for screen readers

---

### C3. Kannada Language Support (i18n)

**Why:** GHS Kotabagi is in rural Karnataka. Many local teachers may be more comfortable reading Kannada than English. Adding even partial Kannada support would make this app significantly more inclusive.

**Recommended approach — simple key-value i18n (no heavy library):**

**New file:** `src/lib/i18n.ts`
- Define a simple translations object with two keys: `"en"` and `"kn"` (Kannada)
- Export a `useTranslation()` hook that reads the current language from a `LanguageContext`

**New file:** `src/contexts/language-context.tsx`
- Provides `language: "en" | "kn"` and `setLanguage` to the whole app
- Persists to `localStorage`

**Language toggle:** Add a small `EN | ಕನ್ನಡ` toggle button in the `Header` (next to the theme toggle)

**What to translate (Phase 1 — most important):**
- All navigation labels (Dashboard, Classes, Mark Attendance, Class Mood, etc.)
- Page titles and descriptions
- Button labels (Save, Delete, Add Student, Export, Import, etc.)
- Common messages ("No students yet", "Loading...", "Saved successfully")
- Form field labels (Name, Roll Number, Class, Gender, DOB, etc.)

**What NOT to translate yet:** Error messages, toast notifications (these can come in Phase 2)

---

## Files Summary

| Action | File | Purpose |
|---|---|---|
| MODIFY | `src/contexts/auth-context.tsx` | Auto sign-out, role fetching |
| MODIFY | `src/routes/_app.tsx` | Role-based UI hiding, install banner |
| MODIFY | `src/routes/_app/student.$studentId.tsx` | Role-based delete button |
| MODIFY | `src/lib/cloudinary.ts` | Add `getThumbnailUrl()` helper |
| MODIFY | `src/lib/firebase.ts` | Enable Firestore offline persistence |
| MODIFY | `src/hooks/use-students.ts` | Fix staleTime for past attendance dates |
| MODIFY | `src/styles.css` | Add focus-visible ring styles |
| MODIFY | `vite.config.ts` | Add PWA plugin |
| CREATE | `src/components/layout/install-pwa-banner.tsx` | PWA install prompt UI |
| CREATE | `src/lib/i18n.ts` | Translation strings (EN + Kannada) |
| CREATE | `src/contexts/language-context.tsx` | Language selection context |
