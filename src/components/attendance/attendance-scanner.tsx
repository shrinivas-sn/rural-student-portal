import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStudents } from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { getDb } from "@/lib/firebase";
import { getCollectionName } from "@/lib/collections";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { getFaceApi, FACE_MATCH_THRESHOLD } from "@/lib/face-api";
import { toast } from "sonner";
import { Camera, StopCircle } from "lucide-react";
import { format } from "date-fns";

export function AttendanceScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const matcherRef = useRef<any>(null);
  const [running, setRunning] = useState(false);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const { data: students = [] } = useStudents();
  const { isDemoMode } = useAuth();
  const today = format(new Date(), "yyyy-MM-dd");

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRunning(false);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    try {
      // Request camera FIRST, synchronously within the user gesture, so the
      // browser preserves the gesture context and shows the permission prompt.
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;

      const faceapi = await getFaceApi();
      const labeled = students
        .filter((s) => s.faceDescriptor && s.faceDescriptor.length)
        .map(
          (s) =>
            new faceapi.LabeledFaceDescriptors(s.id, [
              new Float32Array(s.faceDescriptor!),
            ]),
        );
      if (labeled.length === 0) {
        toast.error("No student face descriptors found. Scan faces in profiles first.");
        stop();
        return;
      }
      matcherRef.current = new faceapi.FaceMatcher(labeled, FACE_MATCH_THRESHOLD);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setRunning(true);

      intervalRef.current = setInterval(async () => {
        if (!videoRef.current) return;
        const detections = await faceapi
          .detectAllFaces(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions(),
          )
          .withFaceLandmarks()
          .withFaceDescriptors();

        for (const det of detections) {
          const match = matcherRef.current.findBestMatch(det.descriptor);
          if (match.label !== "unknown" && !marked.has(match.label)) {
            const student = students.find((s) => s.id === match.label);
            if (!student) continue;
            try {
              const db = getDb();
              const colName = getCollectionName("attendance", isDemoMode);
              await addDoc(collection(db, colName), {
                studentId: student.id,
                name: student.name,
                class: student.standard,
                date: today,
                status: "Present",
                method: "face",
                timestamp: serverTimestamp(),
              });
              setMarked((m) => new Set(m).add(student.id));
              toast.success(`Marked: ${student.name}`);
            } catch (e) {
              console.error(e);
            }
          }
        }
      }, 1500);
    } catch (e) {
      toast.error((e as Error).message);
      stop();
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Live Scanner</CardTitle>
        <Badge variant="secondary">{marked.size} marked today</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          {!running && (
            <div className="absolute inset-0 flex items-center justify-center text-muted">
              <Camera className="h-10 w-10 opacity-50" />
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {running ? (
            <Button variant="destructive" onClick={stop}>
              <StopCircle className="mr-1 h-4 w-4" /> Stop
            </Button>
          ) : (
            <Button onClick={start}>
              <Camera className="mr-1 h-4 w-4" /> Start Scanner
            </Button>
          )}
        </div>
        {isDemoMode && (
          <p className="text-xs text-muted-foreground">
            Demo Mode: attendance writes go to the <code>demo_attendance</code> collection.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
