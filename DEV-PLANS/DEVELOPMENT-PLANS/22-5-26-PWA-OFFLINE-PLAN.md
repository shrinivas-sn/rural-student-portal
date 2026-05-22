# 📱 Offline PWA Implementation Plan
**Feature:** Progressive Web App & Offline Support
**Goal:** Allow teachers to install the app on their phone homescreen and mark attendance even if the internet drops.

---

## 1. App Shell Caching (`vite-plugin-pwa`)
We need the app to load its UI (HTML, CSS, JS) without an internet connection.
- **Install Package:** Add `vite-plugin-pwa` to the project.
- **Update `vite.config.ts`:** Configure the plugin to auto-generate a Service Worker. 
- **Manifest File:** Add standard PWA manifest details (App Name: "GHS Kotabagi", theme colors, display mode: `standalone`).
- **Icons:** Ensure there is a 192x192 and 512x512 logo in the `public/` folder for the homescreen icon.

## 2. Database Offline Persistence (Firebase)
The UI might load, but we need the data to be there too. Firestore has this built-in, we just need to turn it on.
- **Update `src/lib/firebase.ts`:**
  - Import `enableIndexedDbPersistence` (or `initializeFirestore` with local cache).
  - Enable it when initializing the database. 
  - *Result:* When the internet drops, Firestore reads from the local device cache. If a teacher marks attendance offline, Firestore queues the write and automatically pushes it to the server when the internet returns.

## 3. UI Indicators (Optional but Recommended)
- **Offline Badge:** Add a small hook `useIsOnline()` that listens to the browser's `online/offline` events. 
- Show a tiny "You are offline" badge in the `Header` so the teacher knows their changes are currently being saved locally.

---
**Risk Level:** Low. PWA configuration doesn't change existing app logic, it just wraps it in a caching layer. Firebase offline persistence is a native feature.
