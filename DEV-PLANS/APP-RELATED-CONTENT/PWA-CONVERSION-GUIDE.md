# 📱 Progressive Web App (PWA) Conversion Guide
**App:** Rural Student Portal (GHS Kotabagi)
**Date:** 26 May 2026

This document is a comprehensive, detailed plan for converting the existing web application into a fully functional PWA. Any AI or developer reading this should be able to execute the conversion end-to-end without needing to research the codebase separately.

---

## 1. Current App Architecture (What Exists Today)

### 1.1 Tech Stack
- **Framework:** React 19 + TypeScript + Vite 7
- **Meta-Framework:** TanStack Start (SSR via `@tanstack/react-start`)
- **Router:** TanStack Router — file-based routes in `src/routes/`
- **Data Layer:** TanStack React Query + Firebase Firestore (v12)
- **Auth:** Firebase Auth (Google sign-in for staff), Custom roll+DOB auth for students
- **Deployment:** Cloudflare Workers via `@cloudflare/vite-plugin` + `wrangler.jsonc`
- **Package Manager:** Bun (`bun.lock`, `bunfig.toml`)

### 1.2 File Structure (Relevant to PWA)
```
rural-student-portal/
├── public/
│   ├── manifest.json          ← Already exists (basic, needs enhancement)
│   ├── favicon.ico
│   └── images/
│       ├── app-logo.png       ← 192x192 app icon (already used as PWA icon)
│       └── school-logo.jpg
├── src/
│   ├── routes/
│   │   ├── __root.tsx         ← HTML shell, <head> tags, manifest link already present
│   │   ├── _app.tsx           ← Staff layout (sidebar + header)
│   │   ├── _app/              ← Staff pages (dashboard, attendance, etc.)
│   │   ├── student.tsx        ← Student layout (header + bottom nav)
│   │   ├── student/           ← Student pages
│   │   └── student-login.tsx  ← Student login page
│   ├── contexts/
│   │   ├── auth-context.tsx        ← Staff auth (Firebase Google)
│   │   └── student-auth-context.tsx ← Student auth (roll+DOB, sessionStorage)
│   ├── hooks/
│   │   ├── use-is-online.ts        ← Basic navigator.onLine hook
│   │   └── use-online-status.ts    ← Used by OfflineBanner
│   ├── components/common/
│   │   └── offline-banner.tsx      ← Floating "No internet" pill
│   ├── lib/
│   │   └── firebase.ts            ← Firebase init + IndexedDB persistence ALREADY enabled
│   ├── server.ts              ← SSR entry for Cloudflare Workers
│   └── router.tsx             ← Router creation
├── vite.config.ts             ← Uses @lovable.dev/vite-tanstack-config (wraps Vite + plugins)
├── wrangler.jsonc             ← Cloudflare Workers deployment config
└── package.json
```

### 1.3 What Already Exists for PWA
The app already has partial PWA setup:

| Item | Status | Location |
|------|--------|----------|
| `manifest.json` | ✅ Exists | `public/manifest.json` |
| Manifest link in `<head>` | ✅ Exists | `src/routes/__root.tsx` line 95 |
| `theme-color` meta tag | ✅ Exists | `src/routes/__root.tsx` line 82 |
| `apple-touch-icon` | ✅ Exists | `src/routes/__root.tsx` line 93 |
| App icon (192x192) | ✅ Exists | `public/images/app-logo.png` |
| `display: standalone` | ✅ Set | `public/manifest.json` |
| Firebase IndexedDB persistence | ✅ Enabled | `src/lib/firebase.ts` lines 42-54 |
| Offline detection banner | ✅ Working | `src/components/common/offline-banner.tsx` |
| Service Worker | ❌ Missing | No SW file, no registration script |
| 512x512 icon (separate file) | ❌ Missing | `manifest.json` references the same 192x192 file for both sizes |
| Install prompt UI | ❌ Missing | No custom install button |
| Push Notifications (FCM) | ❌ Missing | Firebase Messaging not initialized |

### 1.4 Firebase Offline Persistence — Already Done
In `src/lib/firebase.ts`, the `getDb()` function already calls:
```ts
enableIndexedDbPersistence(_db).catch((err) => { ... });
```
This means Firestore data is **already cached locally** in IndexedDB. If a teacher opens the app, loads student data, then loses internet, the cached data will still render. However:
- **Reads work offline** ✅ (from IndexedDB cache)
- **Writes queue offline** ✅ (Firestore SDK queues them and syncs when online)
- **App shell does NOT load offline** ❌ (no Service Worker to cache HTML/CSS/JS)

This is the key gap: the browser still needs to fetch the HTML/CSS/JS from the server on every visit. A Service Worker fixes this.

---

## 2. PWA Conversion — Exact Changes Required

### 2.1 Install `vite-plugin-pwa`

**Command:**
```bash
bun add -D vite-plugin-pwa
```

**What this does:** Generates a Service Worker at build time that caches the app shell (HTML, CSS, JS, fonts) and handles updates. It also injects the manifest automatically.

**Important note for this project:** `vite.config.ts` uses `@lovable.dev/vite-tanstack-config` which wraps Vite's `defineConfig`. The PWA plugin must be added via the `vite.plugins` array inside this wrapper. Direct `defineConfig` from Vite will NOT work.

### 2.2 Update `vite.config.ts`

**Current file:**
```ts
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
});
```

**New file:**
```ts
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      VitePWA({
        registerType: "prompt",  // Show "Update available" toast, don't auto-reload
        includeAssets: ["favicon.ico", "images/app-logo.png", "images/school-logo.jpg"],
        manifest: false,  // We already have public/manifest.json — don't generate a new one
        workbox: {
          // Cache these file types in the Service Worker
          globPatterns: ["**/*.{js,css,html,ico,png,jpg,svg,woff,woff2}"],
          // Don't cache Firebase Auth or Firestore API calls — they must be live
          navigateFallbackDenylist: [/^\/api/, /firestore\.googleapis\.com/, /identitytoolkit/],
          runtimeCaching: [
            {
              // Cache Google Fonts CSS and font files
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com/,
              handler: "CacheFirst",
              options: {
                cacheName: "google-fonts",
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
      }),
    ],
  },
});
```

**Why `registerType: "prompt"`:** With `"autoUpdate"`, the app would reload silently mid-use — dangerous if a teacher is marking attendance. `"prompt"` shows a toast asking the user to refresh at their convenience.

**Why `manifest: false`:** We already have `public/manifest.json` linked in `__root.tsx`. Generating a second manifest would create conflicts.

### 2.3 Update `public/manifest.json`

**Current issue:** Both icon entries reference the same `app-logo.png` (192x192) with different declared sizes. The 512x512 entry is a lie — the actual file is only 192x192.

**Fix needed:**
1. Generate a proper 512x512 icon from the existing `app-logo.png` (upscale or regenerate).
2. Save it as `public/images/app-logo-512.png`.
3. Update `manifest.json`:

```json
{
  "name": "GHS Kotabagi — Student Portal",
  "short_name": "GHS Kotabagi",
  "description": "AI-powered student management portal for GHS Kotabagi.",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait",
  "theme_color": "#3b82f6",
  "background_color": "#0f172a",
  "categories": ["education"],
  "icons": [
    {
      "src": "/images/app-logo.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/images/app-logo-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

### 2.4 Register the Service Worker in the App

**File to create:** `src/lib/pwa.ts`
```ts
// PWA Service Worker registration + update prompt.
// Call registerSW() once from __root.tsx or main entry.
// Uses the "prompt" strategy — shows a toast when a new version is available.
import { registerSW } from "virtual:pwa-register";
import { toast } from "sonner";

export function initPWA() {
  if (typeof window === "undefined") return;

  const updateSW = registerSW({
    onNeedRefresh() {
      toast("App update available", {
        description: "A new version is ready. Tap to reload.",
        duration: Infinity,
        action: {
          label: "Update",
          onClick: () => updateSW(true),
        },
      });
    },
    onOfflineReady() {
      toast.success("App ready for offline use", {
        description: "You can now use the portal without internet.",
        duration: 3000,
      });
    },
  });
}
```

**File to modify:** `src/routes/__root.tsx`
- Add `import { initPWA } from "@/lib/pwa";` at the top
- Call `initPWA()` inside `RootComponent` using a `useEffect`:
```ts
useEffect(() => { initPWA(); }, []);
```
- This replaces the static `{ rel: "manifest", href: "/manifest.json" }` link ONLY if `vite-plugin-pwa` generates its own manifest. Since we set `manifest: false`, the existing link stays.

### 2.5 TypeScript Declaration for Virtual Module

**File to create:** `src/vite-env.d.ts` (or add to existing)
```ts
/// <reference types="vite-plugin-pwa/client" />
```
This tells TypeScript about the `virtual:pwa-register` module so imports don't error.

---

## 3. Custom Install Prompt UI

### 3.1 What This Does
When a user visits the site in Chrome/Edge on Android, the browser fires a `beforeinstallprompt` event. We intercept it to show a custom "Install App" button instead of the browser's generic prompt.

### 3.2 Implementation

**File to create:** `src/hooks/use-install-prompt.ts`
```ts
// Hook to capture the browser's PWA install prompt event.
// Returns { canInstall, promptInstall } — use in any component.
import { useEffect, useState } from "react";

let deferredPrompt: any = null;

export function useInstallPrompt() {
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e;
      setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // If app is already installed, hide the button
    window.addEventListener("appinstalled", () => setCanInstall(false));

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setCanInstall(false);
    deferredPrompt = null;
  };

  return { canInstall, promptInstall };
}
```

### 3.3 Where to Show the Install Button
- **Student login page** (`src/routes/student-login.tsx`): Below the login form, show "📲 Install App for faster access" button.
- **Staff sidebar footer** (`src/routes/_app.tsx`): In the `SidebarFooter`, show an "Install App" link if `canInstall` is true.
- Both should use `useInstallPrompt()` and call `promptInstall()` on click.

---

## 4. Push Notifications via Firebase Cloud Messaging (FCM)

### 4.1 Overview
When an admin posts a new notice, all students with notification permission get an instant push alert on their phone — even when the app is closed.

### 4.2 Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `public/firebase-messaging-sw.js` | Create | FCM requires a dedicated service worker file at the root. This runs in the background to receive push messages. |
| `src/lib/fcm.ts` | Create | Initialize Firebase Messaging, request permission, get device token, save token to Firestore. |
| `src/routes/student.tsx` | Modify | Call `requestNotificationPermission()` after student login. |
| `src/hooks/use-notices.ts` | Modify | After `addDoc()` in the notice creation mutation, trigger a Cloud Function or direct FCM API call. |

### 4.3 Firebase Console Setup Required
1. Go to Firebase Console → Project Settings → Cloud Messaging.
2. Enable Cloud Messaging API (if not already).
3. Generate a VAPID key (Web Push certificate key pair).
4. Save the VAPID key as an environment variable or constant in `src/lib/fcm.ts`.

### 4.4 `public/firebase-messaging-sw.js` Content
```js
// Firebase Messaging background service worker.
// This file MUST be at the public root (served from /).
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDZex_AUGuhUsk7Zxl9FoHZ8f_YTJoBFRA",
  authDomain: "ghs-kotabagi-website.firebaseapp.com",
  projectId: "ghs-kotabagi-website",
  storageBucket: "ghs-kotabagi-website.appspot.com",
  messagingSenderId: "229528072492",
  appId: "1:229528072492:web:85791ee4e2257f9922fc89",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || "New Notice", {
    body: body || "You have a new notification from GHS Kotabagi.",
    icon: "/images/app-logo.png",
    badge: "/images/app-logo.png",
  });
});
```

### 4.5 `src/lib/fcm.ts` Content
```ts
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { getFirebaseApp } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { toast } from "sonner";

const VAPID_KEY = "YOUR_VAPID_KEY_FROM_FIREBASE_CONSOLE"; // Replace after setup

export async function requestNotificationPermission(studentId: string) {
  if (typeof window === "undefined") return;
  if (!("Notification" in window)) return;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return;

  try {
    const messaging = getMessaging(getFirebaseApp());
    const token = await getToken(messaging, { vapidKey: VAPID_KEY });

    // Save the token to the student's Firestore document
    const db = getDb();
    await setDoc(doc(db, "fcm_tokens", studentId), {
      token,
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    // Show in-app toasts when the app is in the foreground
    onMessage(messaging, (payload) => {
      const { title, body } = payload.notification || {};
      toast(title || "New Notice", { description: body });
    });
  } catch (err) {
    console.warn("[FCM] Token registration failed:", err);
  }
}
```

### 4.6 Sending Notifications (Server-Side)
When admin creates a notice, a Cloud Function (Firebase Functions) should trigger:
1. Read all tokens from `fcm_tokens` collection.
2. Filter by `targetClass` if the notice targets a specific class.
3. Send push via `admin.messaging().sendEachForMulticast()`.

This requires creating a Firebase Cloud Function (separate deployment), not part of the React app code. Can be planned as Phase 2.

### 4.7 New Firestore Collection
```
fcm_tokens/{studentId}
├── token: string (FCM device token)
└── updatedAt: string (ISO date)
```

---

## 5. Native Mobile Feature Integrations

### 5.1 Haptic Feedback (Vibration)
**Use cases:**
- Face recognized successfully during attendance → short vibration (100ms)
- Error during scan → double vibration ([100, 50, 100])
- Notice marked as pinned → single tap (50ms)

**Implementation:** Add a utility function in `src/lib/haptics.ts`:
```ts
export function vibrate(pattern: number | number[] = 50) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}
```

Then call `vibrate()` at the relevant points in:
- `src/routes/_app/attendance.$classId.tsx` (face scan success/fail)
- `src/routes/_app/notices.tsx` (pin toggle)

### 5.2 Web Share API
**Use case:** Teacher generates a PDF attendance report and wants to share it via WhatsApp to parents.

**Implementation:** In `src/lib/pdf.ts`, after generating the PDF blob, add:
```ts
if (navigator.share && navigator.canShare) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: "Attendance Report" });
    return; // shared via native share sheet
  }
}
// Fallback: download as usual
```

---

## 6. Cloudflare Workers Compatibility Notes

This app deploys to **Cloudflare Workers** via `wrangler.jsonc`. Important considerations:

- The PWA Service Worker runs **in the browser**, not on Cloudflare Workers. These are two completely different "workers" — no conflict.
- The `vite-plugin-pwa` generates `sw.js` in the `dist/` output during `vite build`. Cloudflare serves static files from `dist/` automatically.
- `firebase-messaging-sw.js` must be in `public/` so it's served from the domain root (`/firebase-messaging-sw.js`).
- No changes needed to `wrangler.jsonc` or `src/server.ts`.

---

## 7. Implementation Order (Phases)

### Phase 1: Core PWA (App Shell Caching + Install Prompt)
1. `bun add -D vite-plugin-pwa`
2. Update `vite.config.ts` with `VitePWA` plugin config
3. Create `src/lib/pwa.ts` — SW registration + update toast
4. Create `src/vite-env.d.ts` — TypeScript declaration
5. Add `initPWA()` call in `__root.tsx`
6. Generate 512x512 icon, update `manifest.json`
7. Create `src/hooks/use-install-prompt.ts`
8. Add "Install App" buttons to student login + staff sidebar

**Result:** App installable on Android/iOS, loads offline (cached shell), shows update prompts.

### Phase 2: Push Notifications
1. Enable FCM in Firebase Console, get VAPID key
2. Create `public/firebase-messaging-sw.js`
3. Create `src/lib/fcm.ts`
4. Call `requestNotificationPermission()` after student login
5. Create Firebase Cloud Function to send push on notice creation
6. Create `fcm_tokens` Firestore collection

**Result:** Students get instant phone notifications when admin posts a notice.

### Phase 3: Native Enhancements
1. Create `src/lib/haptics.ts`, add vibration calls
2. Add Web Share API to PDF export
3. Test on real Android devices

**Result:** Native-feeling interactions with vibration feedback and sharing.

---

## 8. Files Summary — Complete Change List

| File | Action | Phase |
|------|--------|-------|
| `vite.config.ts` | Modify — add VitePWA plugin | 1 |
| `public/manifest.json` | Modify — add 512x512 icon, add `categories` | 1 |
| `public/images/app-logo-512.png` | Create — 512x512 icon | 1 |
| `src/lib/pwa.ts` | Create — SW registration + update toast | 1 |
| `src/vite-env.d.ts` | Create — TypeScript virtual module declaration | 1 |
| `src/routes/__root.tsx` | Modify — add `initPWA()` call in useEffect | 1 |
| `src/hooks/use-install-prompt.ts` | Create — install prompt hook | 1 |
| `src/routes/student-login.tsx` | Modify — add "Install App" button | 1 |
| `src/routes/_app.tsx` | Modify — add "Install App" in sidebar footer | 1 |
| `public/firebase-messaging-sw.js` | Create — FCM background SW | 2 |
| `src/lib/fcm.ts` | Create — FCM init, token save, foreground handler | 2 |
| `src/routes/student.tsx` | Modify — call `requestNotificationPermission()` | 2 |
| `src/lib/haptics.ts` | Create — vibration utility | 3 |
| `src/lib/pdf.ts` | Modify — add Web Share API fallback | 3 |

---

## 9. Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| `vite-plugin-pwa` conflicts with `@lovable.dev/vite-tanstack-config` | Build may fail | Add via `vite.plugins` array, not top-level. Test build immediately after adding. |
| Service Worker caches stale JS/CSS | Users see old UI | `registerType: "prompt"` + toast ensures users are aware of updates. |
| Firebase Messaging SW conflicts with PWA SW | Duplicate SWs | `vite-plugin-pwa` and `firebase-messaging-sw.js` are separate SWs — FCM requires its own. They coexist without issues. |
| Cloudflare Workers SSR + Service Worker overlap | Routing conflicts | `navigateFallbackDenylist` excludes API routes. SW only caches static assets. |
| `sessionStorage` (student auth) clears when app is "installed" | Student gets logged out | No issue — `sessionStorage` persists in standalone PWA mode as long as the tab stays open. Same behavior as browser. |
| Older phones don't support Service Workers | App won't install | Graceful degradation — the app works exactly as it does today (regular website). Zero breakage. |

---

## 10. How to Revert PWA (If Needed)

If the PWA conversion causes any issues, here's how to fully remove it:

1. **Remove `vite-plugin-pwa`:** `bun remove vite-plugin-pwa`
2. **Revert `vite.config.ts`:** Remove the `VitePWA(...)` plugin entry and `import`.
3. **Delete files:** `src/lib/pwa.ts`, `src/vite-env.d.ts`, `src/hooks/use-install-prompt.ts`, `public/firebase-messaging-sw.js`, `src/lib/fcm.ts`, `src/lib/haptics.ts`
4. **Revert modified files:** Remove `initPWA()` from `__root.tsx`. Remove install buttons from `student-login.tsx` and `_app.tsx`.
5. **The `public/manifest.json` and manifest link in `__root.tsx` can stay** — they are harmless without a Service Worker.
6. `src/lib/firebase.ts` — IndexedDB persistence can stay (it's useful even without PWA).

No business logic, routing, or Firestore data is affected by any of these changes. PWA is a pure add-on layer.
