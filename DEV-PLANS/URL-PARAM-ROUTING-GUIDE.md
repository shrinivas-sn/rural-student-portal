# Guide: URL Parameter-Based Routing & Feature Isolation

This document explains a powerful architecture pattern used to serve entirely different app experiences (e.g., a "Recruiter Sandbox" or "Guest Mode") on the exact same routes, using only a URL parameter and Session Storage. 

This guide is designed for AI agents and developers looking to implement frictionless, isolated environments without building separate web pages or deploying multiple codebases.

---

## 1. The Concept: "Invisible" Routing

Instead of routing users to `demo.yourapp.com` or `yourapp.com/recruiter`, we keep them on the main URL but append a query parameter:
`yourapp.com?mode=recruiter`

When the React application loads, it intercepts this parameter before the standard routing or authentication logic kicks in. It then sets a session-level flag that forces the app to load a different context (different roles, different databases) while keeping the user on the exact same UI components.

### Benefits of this Approach:
- **Zero Friction:** Users don't need to create accounts, log in, or click "Guest Mode" buttons. They click a link and are instantly inside.
- **Single Codebase:** You don't need to duplicate UI components for a "Demo Dashboard" vs a "Real Dashboard".
- **Data Isolation:** By prefixing database calls based on the mode, test users can have full read/write access without ever touching production data.

---

## 2. Step-by-Step Implementation Guide

To replicate this pattern efficiently in any React/SPA architecture, follow these three core steps:

### Step 1: The Detection & Persistence Hook
You need a mechanism to detect the parameter on the very first load and persist it so it survives page reloads and standard React Router navigation. `sessionStorage` is perfect here because it clears automatically when the tab is closed.

```typescript
// hooks/use-mode-detector.ts
import { useState } from "react";

const SESSION_KEY = "app_special_mode";

function detectAndStore(): boolean {
  if (typeof window === "undefined") return false;
  
  // 1. Check URL for the parameter
  const params = new URLSearchParams(window.location.search);
  if (params.get("mode") === "special") {
    sessionStorage.setItem(SESSION_KEY, "1");
    return true;
  }
  
  // 2. Fallback to existing session storage
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

let _cached: boolean | null = null;

export function isSpecialMode(): boolean {
  if (_cached !== null) return _cached;
  _cached = detectAndStore();
  return _cached;
}

export function useSpecialMode(): boolean {
  const [isSpecial] = useState(() => isSpecialMode());
  return isSpecial;
}
```

### Step 2: The Context Override (Bypassing Auth)
Your application's root Authentication Context needs to respect this flag. If the flag is present, the app should bypass normal login flows and instantly provide a mock authenticated state.

```tsx
// contexts/auth-context.tsx
import { createContext, useState, useEffect } from "react";
import { isSpecialMode } from "../hooks/use-mode-detector";

export const AuthContext = createContext<any>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const specialMode = isSpecialMode();
  
  // If in special mode, hardcode the role and bypass loading
  const [user, setUser] = useState(specialMode ? { name: "Guest User" } : null);
  const [role, setRole] = useState(specialMode ? "guest" : null);

  useEffect(() => {
    // If special mode is active, DO NOT run standard Firebase/Supabase Auth
    if (specialMode) return; 

    // ... normal auth listener logic goes here ...
  }, [specialMode]);

  return (
    <AuthContext.Provider value={{ user, role, isSpecialMode: specialMode }}>
      {children}
    </AuthContext.Provider>
  );
}
```

### Step 3: Database Isolation via Dynamic Prefixing
If the special mode grants write access, it **must** be isolated from production data. The cleanest way to do this without changing your UI components is to intercept the database reference functions.

Instead of calling `collection(db, "users")`, all components must use a helper function:

```typescript
// lib/collections.ts
export function getCollectionName(baseName: string, isSpecialMode: boolean): string {
  // If special mode is active, read/write to an isolated sandbox collection
  if (isSpecialMode) return `sandbox_${baseName}`;
  
  return baseName;
}
```

Usage in a component:
```tsx
const { isSpecialMode } = useAuth();
// Resolves to "sandbox_users" or "users"
const colName = getCollectionName("users", isSpecialMode); 
const data = await getDocs(collection(db, colName));
```

---

## 3. Important Considerations

### What this DOES NOT do:
- **It does not protect the sandbox.** Anyone with the URL `?mode=special` gets in. This is why it is used for demos, recruiters, or public sandboxes, not for secure private access.
- **It does not prevent data collision inside the sandbox.** If two recruiters click the link at the same time, they share the same `sandbox_` database. 

### Data Cleanup Strategy
Because the sandbox allows public writes, it will accumulate junk data. You must build an Admin-only "Reset Sandbox" function.
1. The admin clicks "Reset".
2. The function deletes all documents in the `sandbox_*` collections.
3. The function re-seeds those collections with static, fictional JSON data so the next visitor doesn't see a blank app.

### Guarding File Uploads
If your app allows file uploads (e.g., to S3 or Cloudinary), you should explicitly block these when `isSpecialMode` is true to prevent malicious binary uploads or storage cost bloat from anonymous users.
