import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMoodFaceApi } from "@/lib/face-api";
import { toast } from "sonner";
import { Camera, StopCircle } from "lucide-react";

const EMOJI: Record<string, string> = {
  happy: "😊",
  sad: "😢",
  angry: "😠",
  surprised: "😮",
  neutral: "😐",
  fearful: "😨",
  disgusted: "🤢",
};

export function MoodMonitor() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [running, setRunning] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRunning(false);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    try {
      // Acquire camera first inside the user gesture before any other awaits
      // so the browser keeps the permission prompt tied to the click.
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      const faceapi = await getMoodFaceApi();
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          console.warn("Autoplay block or playback interruption on video element:", playErr);
        }
      }
      setRunning(true);
      intervalRef.current = setInterval(async () => {
        if (!videoRef.current) return;
        const results = await faceapi
          .detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();
        const fresh: Record<string, number> = {};
        for (const r of results) {
          const top = Object.entries(r.expressions).sort(
            ([, a], [, b]) => (b as number) - (a as number),
          )[0];
          if (top) fresh[top[0]] = (fresh[top[0]] ?? 0) + 1;
        }
        setCounts(fresh);
      }, 1000);
    } catch (e) {
      toast.error((e as Error).message);
      stop();
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Live Mood</CardTitle>
        <div className="text-xs text-muted-foreground">
          {Object.values(counts).reduce((a, b) => a + b, 0)} faces detected
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        </div>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-7">
          {Object.keys(EMOJI).map((k) => (
            <div
              key={k}
              className="flex flex-col items-center rounded-lg border p-2 text-sm"
            >
              <div className="text-2xl">{EMOJI[k]}</div>
              <div className="capitalize text-xs text-muted-foreground">{k}</div>
              <div className="font-semibold">{counts[k] ?? 0}</div>
            </div>
          ))}
        </div>
        <div>
          {running ? (
            <Button variant="destructive" onClick={stop}>
              <StopCircle className="mr-1 h-4 w-4" /> Stop
            </Button>
          ) : (
            <Button onClick={start}>
              <Camera className="mr-1 h-4 w-4" /> Start
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
