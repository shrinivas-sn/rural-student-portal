// Web Speech API wrapper — continuous background listening with wake word.
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";

export type VoiceIntent =
  | { kind: "navigate"; to: "dashboard" | "attendance" | "mood" | "reports" | "notices" }
  | { kind: "start"; what: "attendance" | "mood" }
  | { kind: "stop"; what: "attendance" | "mood" }
  | { kind: "download-report"; classId: "8" | "9" | "10" }
  | { kind: "mark-absent"; name: string }
  | { kind: "mark-present"; name: string }
  | { kind: "check-status"; name: string }
  | { kind: "query-missing" }
  | { kind: "read-notices" }
  | { kind: "finish-scan" };

type VoiceCallback = (intent: VoiceIntent, raw: string) => boolean | Promise<boolean>;

// Page-level listener registry to prevent multiple active SpeechRecognition conflicts
const pageListeners = new Set<VoiceCallback>();

export function registerVoiceListener(cb: VoiceCallback) {
  pageListeners.add(cb);
  return () => {
    pageListeners.delete(cb);
  };
}

export function speak(msg: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;

  // Cancel any ongoing speech so the agent doesn't talk over itself
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(msg);

  // Look for an Indian English (en-IN) voice for natural regional pronunciation
  const voices = window.speechSynthesis.getVoices();
  const inVoice = voices.find((v) => v.lang === "en-IN" || v.lang.startsWith("en-in"));
  if (inVoice) {
    utterance.voice = inVoice;
  }

  // Slightly slower speech rate for clarity in classrooms
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function parseIntent(text: string): VoiceIntent | null {
  const t = text.toLowerCase().trim();

  // 1. Navigation
  if (t.includes("dashboard") || t.includes("home")) {
    return { kind: "navigate", to: "dashboard" };
  }
  if (t.includes("notices") && (t.includes("go to") || t.includes("open") || t.includes("show"))) {
    return { kind: "navigate", to: "notices" };
  }
  if (t.includes("reports") && (t.includes("go to") || t.includes("open") || t.includes("show"))) {
    return { kind: "navigate", to: "reports" };
  }
  if (t.includes("attendance") && (t.includes("go to") || t.includes("open") || t.includes("show"))) {
    return { kind: "navigate", to: "attendance" };
  }
  if (t.includes("mood") && (t.includes("go to") || t.includes("open") || t.includes("show"))) {
    return { kind: "navigate", to: "mood" };
  }

  // 2. Action states
  if (t.includes("start attendance") || t.includes("open scanner")) {
    return { kind: "start", what: "attendance" };
  }
  if (t.includes("stop attendance") || t.includes("close scanner")) {
    return { kind: "stop", what: "attendance" };
  }
  if (t.includes("start mood") || t.includes("start monitor")) {
    return { kind: "start", what: "mood" };
  }
  if (t.includes("stop mood") || t.includes("stop monitor")) {
    return { kind: "stop", what: "mood" };
  }

  // 3. Attendance overrides (e.g., "mark Arjun absent", "Rahul is absent", "absent Priyanka")
  const absentMatch = t.match(/(?:mark\s+)?(.+?)\s+(?:is\s+absent|absent|not\s+here)/i) || t.match(/absent\s+(.+)/i);
  if (absentMatch && absentMatch[1]) {
    return { kind: "mark-absent", name: absentMatch[1].trim() };
  }

  // (e.g., "mark Arjun present", "Rahul is here", "present Priyanka", "add Meena")
  const presentMatch = t.match(/(?:mark\s+)?(.+?)\s+(?:is\s+present|present|here)/i) || t.match(/(?:present|add)\s+(.+)/i);
  if (presentMatch && presentMatch[1]) {
    return { kind: "mark-present", name: presentMatch[1].trim() };
  }

  // 4. Queries (e.g. "is Arjun here?", "status of Rahul")
  const statusMatch = t.match(/is\s+(.+?)\s+(?:present|absent|here|today|marked)/i) || t.match(/(?:check\s+status\s+of|status\s+of)\s+(.+)/i);
  if (statusMatch && statusMatch[1]) {
    return { kind: "check-status", name: statusMatch[1].trim() };
  }

  if (t.includes("who is missing") || t.includes("who is left") || t.includes("who is not here") || t.includes("unmarked")) {
    return { kind: "query-missing" };
  }

  if (t.includes("read notices") || t.includes("what are the notices") || t.includes("read today's notices")) {
    return { kind: "read-notices" };
  }

  if (t.includes("finish scanning") || t.includes("done scanning") || t.includes("submit attendance")) {
    return { kind: "finish-scan" };
  }

  // 5. Download report
  if (t.includes("download") || (t.includes("get") && t.includes("report"))) {
    let cls: "8" | "9" | "10" | null = null;
    if (t.includes("8") || t.includes("eighth")) cls = "8";
    else if (t.includes("9") || t.includes("ninth")) cls = "9";
    else if (t.includes("10") || t.includes("tenth")) cls = "10";
    if (cls) return { kind: "download-report", classId: cls };
  }

  return null;
}

export function useVoiceCommand(onIntent: (intent: VoiceIntent, raw: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isWaitingForCommand, setIsWaitingForCommand] = useState(false);
  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef(false);

  let authContext: any = null;
  try {
    authContext = useAuth();
  } catch {
    // Auth context not wrapped (e.g. static pages)
  }
  const user = authContext?.user;
  const teacherName = user?.displayName ? user.displayName.split(" ")[0] : "Teacher";

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setIsWaitingForCommand(false);
  }, []);

  const start = useCallback(() => {
    if (typeof window === "undefined") return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice control requires Chrome or Edge.");
      return;
    }

    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    shouldListenRef.current = true;
    setIsListening(true);
    toast.info("Voice Agent Activated. Say 'Hey Agent'...");

    try {
      rec.start();
    } catch (e) {
      console.error("Voice start failed", e);
      stop();
      return;
    }

    rec.onresult = (event: any) => {
      const resultIndex = event.resultIndex;
      const transcript = event.results[resultIndex][0].transcript.trim().toLowerCase();
      console.log("[Voice Agent] Raw:", transcript);

      const WAKE_WORD = "hey agent";
      const WAKE_WORD_ALT = "agent";

      let command = transcript;
      let hasWakeWord = false;

      if (transcript.startsWith(WAKE_WORD)) {
        command = transcript.slice(WAKE_WORD.length).trim();
        hasWakeWord = true;
      } else if (transcript.startsWith(WAKE_WORD_ALT)) {
        command = transcript.slice(WAKE_WORD_ALT.length).trim();
        hasWakeWord = true;
      }

      const processCommand = (cmdText: string, rawText: string) => {
        const intent = parseIntent(cmdText);
        if (!intent) {
          const errorMsg = "Sorry, I didn't understand that command.";
          speak(errorMsg);
          toast.warning(errorMsg);
          return;
        }

        // 1. Give page-level registers the first opportunity to resolve
        let handled = false;
        for (const listener of pageListeners) {
          if (listener(intent, rawText)) {
            handled = true;
            break;
          }
        }

        // 2. Fallback to global layout navigation/reports
        if (!handled) {
          onIntent(intent, rawText);
        }
      };

      if (hasWakeWord) {
        if (command) {
          // Direct speech: "Hey Agent, mark Arjun absent"
          processCommand(command, transcript);
        } else {
          // Standalone trigger: "Hey Agent" -> Wait for subsequent phrase
          setIsWaitingForCommand(true);
          const greeting = `Yes, ${teacherName}. How can I help you?`;
          speak(greeting);
          toast.info(greeting);
        }
      } else if (isWaitingForCommand) {
        setIsWaitingForCommand(false);
        processCommand(transcript, transcript);
      }
    };

    rec.onerror = (event: any) => {
      if (event.error === "not-allowed" || event.error === "permission-denied") {
        toast.error("Microphone access blocked. Check browser settings.");
        stop();
      } else if (event.error !== "no-speech") {
        console.warn("Speech recognition error:", event.error);
      }
    };

    // Auto-restart if continuous socket disconnects, unless explicitly stopped
    rec.onend = () => {
      if (shouldListenRef.current) {
        try {
          rec.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

  }, [onIntent, stop, teacherName]);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else start();
  }, [isListening, start, stop]);

  useEffect(() => () => stop(), [stop]);

  return { isListening, toggle, speak };
}
