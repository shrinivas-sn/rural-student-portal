# F15: PWA Push Notifications (Web Push) — Implementation Plan
**Date:** 30 May 2026
**Feature Code:** F15
**Effort:** Medium | **Impact:** High

---

## 1. What We Are Building

An instant, free background push notification system utilizing the browser's native **Web Push API** (W3C standard). This enables students, parents, and teachers to receive popup alerts for school notices even when their browser app is completely closed.

* **Free Service**: Bypasses SMS gateways entirely (no monthly message costs).
* **End-to-End Encryption**: Securely signs payloads using VAPID (Voluntary Application Server Identification) keys so push servers cannot read message contents.
* **Service Worker Integration**: Integrates directly into our existing PWA Service Worker.

---

## 2. Requirements & Setup

### A. Environment Configuration (`.env`)
You will need to generate VAPID keys (we can do this using the `web-push` library). Add the following variables to your `.env` (or Lovable Secrets):
```env
# Exposed to browser client to identify our server
VITE_VAPID_PUBLIC_KEY=your_public_vapid_key_here

# Kept strictly server-side (server function) to sign notifications
VAPID_PRIVATE_KEY=your_private_vapid_key_here
VAPID_SUBJECT=mailto:admin@your-ghs-portal.com
```

### B. Dependencies
* `web-push` (server-side npm package used inside our Server Functions).

---

## 3. Architecture & Data Flow

```mermaid
sequenceDiagram
    participant Browser
    participant SW as Service Worker
    participant DB as Firestore
    participant SF as Server Function
    participant PS as Push Service (Google/Apple)

    Browser->>Browser: Ask user for permission
    Browser->>SW: Register subscription
    SW->>Browser: Return Subscription Object (Endpoint & Keys)
    Browser->>DB: Save Subscription under student/staff account
    Note over Browser,DB: Subscription Cached Offline
    
    Admin/Teacher->>SF: Post Notice (Trigger Push)
    SF->>DB: Fetch subscribers matching target (e.g. Class 8)
    SF->>PS: Send encrypted payload signed with VAPID Private Key
    PS->>SW: Relay Push event to target device (even if closed)
    SW->>Browser: Show Native OS Notification
```

---

## 4. Firestore Schema

Create a new collection `push_subscriptions`. Using the device's subscription hash or subscription endpoint URL as the document ID ensures each device is registered exactly once.

**Document ID**: `subscription_hash` (or UUID generated on registration)
```typescript
interface PushSubscriptionDoc {
  id: string;               // UUID or hash
  userId: string;           // Associated Student ID or Staff Email
  userRole: "student" | "staff";
  class?: string;           // Class ID (e.g., "8" or "all") to allow target notifications
  subscription: {
    endpoint: string;       // Browser push service endpoint
    keys: {
      p256dh: string;       // Client public key
      auth: string;         // Client auth secret
    }
  };
  devicePlatform: string;   // "Android" | "iOS" | "Desktop"
  createdAt: Timestamp;
}
```

---

## 5. Step-by-Step Change Plan

### Step 1: Update the Service Worker
* **File**: `public/sw.js` (or your PWA service worker file)
* **Tasks**:
  1. Add a `push` event listener to receive the notification payload from the push server.
  2. Call `self.registration.showNotification(title, options)` to trigger the native device pop-up.
  3. Add a `notificationclick` event listener to open the app and redirect the user directly to the Notice Board page (`/notices`) when the pop-up is clicked.

### Step 2: Request Permission & Register Subscriptions
* **File**: Create a reusable React hook `hooks/use-push-subscription.ts`.
* **Tasks**:
  1. Request browser notification permissions: `Notification.requestPermission()`.
  2. Subscribe to the push manager: `swRegistration.pushManager.subscribe()`.
  3. Write the subscription object directly to the `push_subscriptions` collection in Firestore.
  4. Call this hook on the Student Dashboard ([student/index.tsx](file:///e:/rural-student-portal/src/routes/student/index.tsx)) and Staff Dashboard ([_app/index.tsx](file:///e:/rural-student-portal/src/routes/_app/index.tsx)) using a clean UI banner: *"Get instant notifications for new notices. [Enable]"*.

### Step 3: Server-Side Push Dispatcher
* **File**: Create a new Server Function in `src/services/push-notifications.ts` (executes securely on the backend server).
* **Tasks**:
  1. Retrieve VAPID keys securely from environment variables.
  2. Query `push_subscriptions` in Firestore for target users (e.g., all subscribers or subscribers belonging to a specific standard like Class 9).
  3. Loop through subscriptions and invoke `webpush.sendNotification()` to dispatch the alert.

### Step 4: Hook into Notice Board Updates
* **File**: Update the notice creation handler (`useAddNotice` in `src/hooks/use-notices.ts`).
* **Tasks**:
  - When a notice is successfully added, call the `sendPushNotification` server function, passing the notice title, body description, and target audience (e.g. `targetClass`).

---

## 6. Definition of Done & Safety Guardrails

- [ ] **No Key Exposure**: The VAPID private key is strictly isolated inside the Server Function.
- [ ] **Targeted Alerts**: Posting a notice to "Class 8" only triggers pushes to students subscribed to "Class 8", not the entire school.
- [ ] **Safe Permission Request**: The prompt is triggered by a user action (a card banner button click) rather than popping up instantly on load, ensuring a high opt-in rate.
- [ ] **Background Processing**: Notifications display correctly even if Chrome/Safari is fully closed in the background.
- [ ] **No App Logic Breakage**: Offline functionality and existing notice hooks remain stable.
