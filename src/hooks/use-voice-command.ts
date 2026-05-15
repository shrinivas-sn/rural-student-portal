// Web Speech API wrapper — same intent set as app-code/js/main.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type Intent =
  | { kind: "navigate"; to: "dashboard" | "attendance" | "mood" }
  | { kind: "start"; what: "attendance" | "mood" }
  | { kind: "stop"; what: "attendance" | "mood" }
  | { kind: "download-report"; classId: "8" | "9" | "10" };

function parseIntent(text: string): Intent | null {
  const t = text.toLowerCase();
  if (t.includes("dashboard") || t.includes("home"))
    return { kind: "navigate", to: "dashboard" };
  if (t.includes("start") && t.includes("attendance"))
    return { kind: "start", what: "attendance" };
  if (t.includes("stop") && t.includes("attendance"))
    return { kind: "stop", what: "attendance" };
  if (t.includes("start") && (t.includes("mood") || t.includes("monitor")))
    return { kind: "start", what: "mood" };
  if (t.includes("stop") && (t.includes("mood") || t.includes("monitor")))
    return { kind: "stop", what: "mood" };
  if (t.includes("download") || (t.includes("get") && t.includes("report"))) {
    let cls: "8" | "9" | "10" | null = null;
    if (t.includes("8") || t.includes("eighth")) cls = "8";
    else if (t.includes("9") || t.includes("ninth")) cls = "9";
    else if (t.includes("10") || t.includes("tenth")) cls = "10";
    if (cls) return { kind: "download-report", classId: cls };
  }
  return null;
}

function speak(msg: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
}

export function useVoiceCommand(onIntent: (intent: Intent, raw: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsListening(false);
  }, []);

  const start = useCallback(() => {
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice control only works in Chrome/Edge.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    setIsListening(true);
    toast.info("Listening...");

    try {
      rec.start();
    } catch (e) {
      console.error("voice start failed", e);
      stop();
      return;
    }

    timerRef.current = setTimeout(() => {
      toast.info("Mic timeout.");
      stop();
    }, 5000);

    rec.onresult = (event: any) => {
      const command = event.results[0][0].transcript as string;
      toast.info(`Command: "${command}"`);
      const intent = parseIntent(command);
      if (intent) {
        onIntent(intent, command);
      } else {
        speak("Sorry, I didn't understand that command.");
      }
      stop();
    };
    rec.onspeechend = () => stop();
    rec.onerror = (event: any) => {
      if (event.error === "not-allowed" || event.error === "permission-denied") {
        toast.error("Mic blocked. Check browser settings.");
      } else if (event.error === "no-speech") {
        toast.info("I didn't hear anything.");
      }
      stop();
    };
  }, [onIntent, stop]);

  const toggle = useCallback(() => {
    if (isListening) stop();
    else start();
  }, [isListening, start, stop]);

  useEffect(() => () => stop(), [stop]);

  return { isListening, toggle, speak };
}
