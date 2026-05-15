## Goal

Rebuild `app-code/` (HTML + vanilla JS) as a modern React 19 + TypeScript app inside this repo, on the existing TanStack Start template. Same business logic and integrations (Firebase Auth, Firestore CRUD, Cloudinary uploads, face-api.js recognition + mood, jsPDF, voice commands, app tour), modernized UI/UX with shadcn/ui, dark mode, charts, and CSV import/export.

## Tech stack

- TanStack Start v1 + React 19 + TypeScript (already in repo)
- Tailwind v4 + shadcn/ui (already configured)
- **Firebase v10 modular SDK** (`firebase/app`, `firebase/auth`, `firebase/firestore`)
- Cloudinary unsigned upload (unchanged endpoint/preset)
- `face-api.js` for face recognition + expression detection
- `jspdf` + `jspdf-autotable` for PDF reports
- `recharts` for dashboard charts
- `papaparse` for CSV import/export
- TanStack Query for Firestore data caching
- Web Speech API for voice (browser-native, no dep)

## What's preserved (no logic changes)

- Firebase project config in `firebase.js` → moved to `src/lib/firebase.ts` verbatim
- `AUTHORIZED_EMAILS` allowlist + Demo/Admin dual-mode (`isDemoMode` → React context)
- `getCollectionName()` helper → same `demo_*` prefix logic
- Cloudinary config + upload flow
- Face descriptor matching threshold + attendance dedup logic
- Voice command intents (dashboard, attendance, mood, download report)
- App Tour content (`tour_data.js` ported to TS module)

## File structure

```text
src/
  lib/
    firebase.ts              # initializeApp + getAuth + getFirestore (v10)
    cloudinary.ts            # uploadToCloudinary()
    collections.ts           # getCollectionName() helper
    pdf.ts                   # generatePDFReport()
    csv.ts                   # importStudents / exportStudents
    face/
      models.ts              # loadFaceModels (lazy)
      recognition.ts         # descriptor compare, attendance scan loop
      mood.ts                # expression detection loop
  contexts/
    auth-context.tsx         # user, isDemoMode, signIn/signOut
    theme-context.tsx        # dark mode (next-themes style)
  hooks/
    use-students.ts          # TanStack Query: list/create/update/delete
    use-attendance.ts        # today's attendance + by-date queries
    use-voice-command.ts     # SpeechRecognition wrapper
    use-face-models.ts
  components/
    layout/
      app-shell.tsx          # sidebar + header layout
      app-sidebar.tsx        # shadcn Sidebar with class links + admin actions
      header.tsx             # title, demo badge, voice button, theme toggle
    auth/
      sign-in-dialog.tsx     # Google sign-in modal (shadcn Dialog)
    dashboard/
      stats-cards.tsx
      class-distribution-chart.tsx   # Recharts pie/bar
      attendance-trend-chart.tsx     # last 7 days line chart
      attendance-class-cards.tsx
    students/
      class-overview.tsx     # boys/girls cards
      students-list.tsx      # search + grid, CSV export/import buttons
      student-card.tsx
      student-profile.tsx    # full edit form, custom fields, documents
      add-student-dialog.tsx
      promote-dialog.tsx
      delete-confirm-dialog.tsx
    attendance/
      attendance-scanner.tsx # face-api live scanner
      attendance-report.tsx  # date picker, table, PDF download
    mood/
      mood-monitor.tsx
    tour/
      app-tour-dialog.tsx    # carousel of tour slides
    ui/                      # existing shadcn components
  routes/
    __root.tsx               # providers (Query, Theme, Auth) + Toaster
    _app.tsx                 # layout route with AppShell <Outlet/>
    _app/index.tsx           # dashboard (/)
    _app/class.$classId.tsx  # /class/8 etc.
    _app/students.$classId.$gender.tsx
    _app/student.$studentId.tsx
    _app/attendance.tsx      # scanner
    _app/attendance.$classId.tsx  # report view
    _app/mood.tsx
```

(Existing placeholder `src/routes/index.tsx` is replaced.)

## Migration steps

### 1. Install dependencies
`firebase`, `@tanstack/react-query`, `recharts`, `papaparse` + `@types/papaparse`, `face-api.js`, `jspdf`, `jspdf-autotable`, `sonner` (toasts), `date-fns`, `next-themes`.

### 2. Foundation
- Port Firebase + Cloudinary config to `src/lib/`.
- Build `AuthProvider`: subscribes to `onAuthStateChanged`, sets `isDemoMode = !AUTHORIZED_EMAILS.includes(user?.email)`, signs out unauthorized users (mirrors `auth.js`).
- Build `ThemeProvider` for dark mode toggle.
- Wire providers in `__root.tsx`.

### 3. Layout
- `_app.tsx` layout route renders `AppShell` (shadcn Sidebar + Header) with `<Outlet/>`.
- Sidebar: class links, Staff Access, Mark Attendance, Class Mood, Promote, User Guide, Sign Out — same items as current HTML.
- Header: page title, DEMO MODE badge, voice command button, theme toggle.

### 4. Data layer
- `use-students.ts`: `useQuery` reading `getCollectionName('students')` (refreshes when `isDemoMode` flips).
- Mutations for create/update/delete with cache invalidation and `sonner` toasts.
- `use-attendance.ts`: today's records + report-by-date queries.

### 5. Pages (port view-by-view)
1. Dashboard — stats cards, **new** class distribution + 7-day attendance Recharts, attendance class cards.
2. Class overview — boys/girls cards.
3. Students list — search, grid, **CSV export/import buttons**.
4. Student profile — full edit, custom fields, profile pic upload (Cloudinary), documents list, face scan dialog.
5. Add/promote/delete dialogs (shadcn Dialog + AlertDialog).
6. Attendance scanner — face-api live loop, today's log, scan count.
7. Attendance report — date picker, table, PDF download (jsPDF).
8. Mood monitor — face-api expression detection, emoji + label.
9. App Tour dialog — carousel of slides from ported `tour_data.ts`.

### 6. Cross-cutting
- Voice commands hook → same intents, dispatches via `useNavigate`.
- Sonner Toaster replaces custom toast.
- All colors via semantic tokens in `src/styles.css` (light + dark variants).
- Face-api models loaded lazily on first scanner/mood mount; copy `/models` to `public/models` (user will need to add the model JSON/bin files if not in repo — I'll flag this).

### 7. Cleanup
- Replace placeholder `src/routes/index.tsx` content.
- Update root `head()` meta (title, description) for the portal.
- Leave `app-code/` intact for reference; document that the React app supersedes it.

## Open items I'll handle inline

- **face-api models**: vanilla app loads them from a CDN/`/models` path. I'll lazy-load from a CDN (face-api.js GitHub jsdelivr) so no binary files need committing. If you'd rather host them yourself, say so and I'll copy them into `public/models/`.
- **Cloudinary cloud name** is empty in the current config — I'll keep the same empty value; uploads will fail until you fill it (same as today).
- I will not change Firebase project IDs, collection names, auth provider, or the `AUTHORIZED_EMAILS` list.

## Out of scope

- No backend/server functions (no Lovable Cloud) — Firebase stays as the only backend.
- No changes to attendance/face matching thresholds or business rules.
- No mobile app, no PWA install (can add later).

## Deliverable

A single ported, working React + TS app accessible at `/` with all routes above. I'll ping you when the migration is complete and the preview is green.
