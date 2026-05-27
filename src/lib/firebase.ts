// Firebase v10 modular SDK initialization.
// Logic and project IDs preserved from app-code/js/config/firebase.js.
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getFirestore,
  enableIndexedDbPersistence,
  type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDZex_AUGuhUsk7Zxl9FoHZ8f_YTJoBFRA",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "ghs-kotabagi-website.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "ghs-kotabagi-website",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "ghs-kotabagi-website.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "229528072492",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:229528072492:web:85791ee4e2257f9922fc89",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-F7GRXR08L7",
};

// SSR-safe singleton
let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (_app) return _app;
  _app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return _app;
}

export function getFirebaseAuth(): Auth {
  if (_auth) return _auth;
  _auth = getAuth(getFirebaseApp());
  return _auth;
}

export function getDb(): Firestore {
  if (_db) return _db;
  _db = getFirestore(getFirebaseApp());

  // ── PWA OFFLINE PERSISTENCE — remove this block to disable offline support ──
  // Only enabled on the client (IndexedDB does not exist in SSR/server context).
  if (typeof window !== "undefined") {
    enableIndexedDbPersistence(_db).catch((err: { code: string }) => {
      if (err.code === "failed-precondition") {
        // Multiple tabs open — persistence active only in the first tab (safe to ignore)
      } else if (err.code === "unimplemented") {
        // Browser doesn't support offline persistence (e.g. old Safari) — safe to ignore
      } else {
        console.warn("[PWA] Firestore offline persistence error:", err.code);
      }
    });
  }
  // ── END PWA OFFLINE PERSISTENCE ──

  return _db;
}

// ── BOOTSTRAP ADMIN LIST ─────────────────────────────────────────────────────
// These emails are used ONLY as a one-time bootstrap mechanism.
// When staff_roles is completely empty, the first login from any of these emails
// automatically creates an admin record in staff_roles.
// After that, all access is managed via the Staff Management page inside the app.
// This list is also used as a fail-safe if Firestore is temporarily unreachable.
export const AUTHORIZED_EMAILS = [
  "shrinivassn772001@gmail.com",
  "vsnemagoudar1978@gmail.com",
];

export function isAuthorizedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return AUTHORIZED_EMAILS.map((e) => e.toLowerCase()).includes(email.toLowerCase());
}
