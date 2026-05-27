# 27-5-26 — Conversational Voice Agent Plan
## (Personalized hands-free "Hey Agent" digital assistant)

---

## Problem Being Solved

### Current State (Inefficient):
1. **Navigation only:** The existing `useVoiceCommand` hook only handles navigating to pages or downloading static reports.
2. **Push-to-talk block:** It operates in single-shot mode with a 5-second timeout, requiring manual triggers and preventing continuous hands-free use.
3. **No conversational confirmation:** The app does not talk back dynamically with personalized user details or confirm specific data changes.
4. **Fragile string matching:** It searches for exact spoken phrases rather than matching names or status keywords flexibly, causing issues in noisy classroom settings.

### Goal:
- Create a continuous, hands-free conversational voice helper ("Hey Agent").
- Personalize speech greetings using the logged-in staff member's name.
- Enable voice actions (like marking students absent or querying status) on the attendance scanning screen without screen interaction.
- Build fuzzy name-matching and error-resilient keyword structures.

---

## Solution: State-Driven Conversational Voice Agent

### Simplified Interaction Model
The voice assistant runs in the background. It only reacts when addressed with the wake word **"Hey Agent"** (or **"Agent"**).

```
User (Teacher): "Hey Agent, is Rahul present?"
Agent (Voice Synthesis): "Rahul Desai is present. He was scanned at 9:15 AM."

User (Teacher): "Hey Agent, mark Arjun absent."
Agent (Voice Synthesis): "Arjun Patil marked absent."
```

---

## What Gets Removed

### Files to DELETE:
*No files will be deleted.* The existing `use-voice-command.ts` will be upgraded in-place to support the new action modes and state.

---

## What Gets Built

### 1. Upgrade Hook: `use-voice-command.ts`
Enhance the existing speech hooks to support:
- **Continuous Listening**: Set `rec.continuous = true` so the microphone stays open without timing out.
- **Wake Word Recognition**: Filter speech input; process intents only when prefixed with *"Hey Agent"* or *"Agent"*.
- **Personalized Greeting**: Read the user's name from `useAuth()` to say *"Yes, [Name]. How can I help you?"*.
- **Speech Synthesis (TTS) Tuning**: Use `window.speechSynthesis` with configuration adjustments (lower speech rate for clear feedback in classrooms, selecting local `en-IN` voice where available).

### 2. Fuzzy Matching Engine: `lib/fuzzy-match.ts` (New)
- Integrate a lightweight fuzzy search algorithm (`fuse.js`) to parse spoken student names.
- Map approximate spellings or partial names (e.g. *"Priya"*) to the registered student records (e.g. *"Priya Kulkarni"*).

### 3. Page Connector: `src/routes/_app/attendance.$classId.tsx`
Connect the voice listener directly to the attendance marking data layer:
- Feed the loaded class list into the fuzzy index.
- Bind voice intent queries (like *"is [Name] here?"* or *"mark [Name] absent"*) to trigger database actions.

---

## Voice Commands Intent Map

| Command Category | Pattern | Action | Spoken Response |
|---|---|---|---|
| **Navigation** | `"open [page]"`, `"go to [page]"` | Route to dashboard, notices, etc. | *"Opening [page]..."* |
| **Mark Absent** | `"mark [name] absent"`, `"[name] is absent"` | Set `status: "Absent"` | *"[Name] marked absent."* |
| **Mark Present** | `"mark [name] present"`, `"[name] is here"` | Set `status: "Present"` | *"[Name] marked present."* |
| **Check Status** | `"is [name] here?"`, `"status of [name]"` | Retrieve student attendance | *"[Name] is [present/absent/unmarked]."* |
| **Query Missing** | `"who is missing?"`, `"who is left?"` | List unmarked students | *"Missing: [Names]"* |
| **Download PDF** | `"download class [8/9/10] report"` | Trigger PDF compilation | *"Downloading report."* |

---

## Build Order

1. **Install** `fuse.js` (fuzzy search dependency).
2. **Build** the fuzzy matching utility (`src/lib/fuzzy-match.ts`).
3. **Upgrade** `use-voice-command.ts` to support continuous listening, wake words, and personalized greets.
4. **Connect** the voice handler to the attendance layout page.
5. **Add** speech synthesis confirmations for overrides and queries.

---

## Impact on Recruiter / Demo Modes
- The feature is fully client-side and relies on loaded query data. It respects `isRecruiter` and `isDemoMode` by updating the correct dynamic collections (e.g., `recruiter_attendance` or `demo_attendance`) automatically when executing database actions.

---

## Firebase Storage Impact
- **Zero storage impact.** All speech processing and fuzzy indexing are done in-memory on the client's browser.

---

## Status
**Pending — awaiting formal approval before implementation.**
