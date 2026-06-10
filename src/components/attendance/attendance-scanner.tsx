import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStudents, fetchTodayAttendanceIds } from "@/hooks/use-students";
import { useAuth } from "@/contexts/auth-context";
import { getDb } from "@/lib/firebase";
import { getCollectionName } from "@/lib/collections";
import {
  addDoc,
  collection,
  deleteDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { getAttendanceFaceApi, FACE_MATCH_THRESHOLD } from "@/lib/face-api";
import { toast } from "sonner";
import { Camera, StopCircle, MessageCircle, PhoneOff } from "lucide-react";
import { format } from "date-fns";
import type { Student } from "@/lib/types";
import { registerVoiceListener, speak } from "@/hooks/use-voice-command";
import { fuzzyMatchStudent } from "@/lib/fuzzy-match";

type ClassId = "8" | "9" | "10";

export function AttendanceScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const matcherRef = useRef<any>(null);
  // useRef instead of useState — the interval closure always reads the latest
  // Set, so already-marked students never get duplicate writes.
  const markedRef = useRef<Set<string>>(new Set());
  const [running, setRunning] = useState(false);
  const [markedCount, setMarkedCount] = useState(0);
  const [selectedClass, setSelectedClass] = useState<ClassId>("8");

  // Absentee alert dialog state
  const [absenteeDialogOpen, setAbsenteeDialogOpen] = useState(false);
  const [absentStudents, setAbsentStudents] = useState<Student[]>([]);
  const [sessionDate, setSessionDate] = useState("");

  const { data: students = [] } = useStudents();
  const { isDemoMode, isRecruiter } = useAuth();

  // Register the page-level voice listener for attendance scanner page
  useEffect(() => {
    const currentDate = format(new Date(), "yyyy-MM-dd");
    const classStudents = students.filter((s) => s.standard === selectedClass);

    const unregister = registerVoiceListener(async (intent: any) => {
      // 1. Mark Absent (remove record from Firestore)
      if (intent.kind === "mark-absent") {
        const student = fuzzyMatchStudent(intent.name, classStudents);
        if (student) {
          markedRef.current.delete(student.id);
          setMarkedCount(markedRef.current.size);
          try {
            const db = getDb();
            const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
            const q = query(
              collection(db, colName),
              where("studentId", "==", student.id),
              where("date", "==", currentDate),
            );
            const snap = await getDocs(q);
            const deletePromises = snap.docs.map((d) => deleteDoc(d.ref));
            await Promise.all(deletePromises);

            speak(`${student.name} marked absent.`);
            toast.success(`Voice: ${student.name} marked absent`);
          } catch (e) {
            console.error("Failed to delete attendance record:", e);
            speak(`Error marking ${student.name} absent.`);
          }
        } else {
          speak(`Could not find student named ${intent.name} in Class ${selectedClass}.`);
        }
        return true; // Handled
      }

      // 2. Mark Present (create record in Firestore)
      if (intent.kind === "mark-present") {
        const student = fuzzyMatchStudent(intent.name, classStudents);
        if (student) {
          if (markedRef.current.has(student.id)) {
            speak(`${student.name} is already marked present.`);
          } else {
            markedRef.current.add(student.id);
            setMarkedCount(markedRef.current.size);
            try {
              const db = getDb();
              const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
              await addDoc(collection(db, colName), {
                studentId: student.id,
                name: student.name,
                class: student.standard,
                date: currentDate,
                status: "Present",
                method: "voice",
                timestamp: serverTimestamp(),
              });

              speak(`${student.name} marked present.`);
              toast.success(`Voice: ${student.name} marked present`);
            } catch (e) {
              markedRef.current.delete(student.id);
              setMarkedCount(markedRef.current.size);
              console.error("Failed to save attendance record:", e);
              speak(`Error marking ${student.name} present.`);
            }
          }
        } else {
          speak(`Could not find student named ${intent.name} in Class ${selectedClass}.`);
        }
        return true; // Handled
      }

      // 3. Check Student Status
      if (intent.kind === "check-status") {
        const student = fuzzyMatchStudent(intent.name, classStudents);
        if (student) {
          const isPresent = markedRef.current.has(student.id);
          if (isPresent) {
            speak(`${student.name} is present.`);
          } else {
            speak(`${student.name} is marked absent.`);
          }
        } else {
          speak(`Could not find student named ${intent.name} in Class ${selectedClass}.`);
        }
        return true; // Handled
      }

      // 4. Query Missing Students
      if (intent.kind === "query-missing") {
        const missing = classStudents.filter((s) => !markedRef.current.has(s.id));
        if (missing.length === 0) {
          speak("All students are marked present.");
        } else if (missing.length <= 5) {
          const names = missing.map((s) => s.name).join(", and ");
          speak(`The missing students are: ${names}.`);
        } else {
          speak(`There are ${missing.length} students missing.`);
        }
        return true; // Handled
      }

      // 5. Finish Scan (Stop and See Absentees)
      if (intent.kind === "finish-scan") {
        speak("Finishing attendance scan.");
        stopAndShowAbsentees();
        return true; // Handled
      }

      return false; // Let global handler process (navigation)
    });

    return () => unregister();
  }, [students, selectedClass, isDemoMode, isRecruiter]);

  const stop = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRunning(false);
  };

  // After the scanner stops, compute who is absent and show the dialog
  const stopAndShowAbsentees = async () => {
    stop();

    const todayStr = format(new Date(), "yyyy-MM-dd");
    setSessionDate(todayStr);

    // All students in the selected class
    const classStudents = students.filter((s) => s.standard === selectedClass);

    // Who was marked present today (from Firestore — includes pre-existing records)
    try {
      const db = getDb();
      const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
      const snap = await getDocs(
        query(
          collection(db, colName),
          where("date", "==", todayStr),
          where("class", "==", selectedClass),
        ),
      );
      const presentIdSet = new Set(
        snap.docs.map((d) => (d.data() as any).studentId as string),
      );

      const absent = classStudents.filter((s) => !presentIdSet.has(s.id));
      setAbsentStudents(absent);
      if (absent.length > 0) {
        setAbsenteeDialogOpen(true);
      } else {
        toast.success(`All students in Class ${selectedClass} are present today! 🎉`);
      }
    } catch (e) {
      console.error("Could not fetch absentees:", e);
      // Don't block the user — just close normally
    }
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    try {
      // Request camera FIRST, synchronously within the user gesture.
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;

      const faceapi = await getAttendanceFaceApi();

      // Only load face descriptors for students in the selected class
      const classStudents = students.filter((s) => s.standard === selectedClass);
      const labeled = classStudents
        .filter((s) => s.faceDescriptor && s.faceDescriptor.length)
        .map(
          (s) =>
            new faceapi.LabeledFaceDescriptors(s.id, [
              new Float32Array(s.faceDescriptor!),
            ]),
        );
      if (labeled.length === 0) {
        toast.error("No student face descriptors found for this class. Scan faces in profiles first.");
        stop();
        return;
      }
      matcherRef.current = new faceapi.FaceMatcher(labeled, FACE_MATCH_THRESHOLD);

      // Pre-populate markedRef with anyone already marked today so we never
      // re-write on refresh or Stop/Start cycles.
      try {
        const todayStr = format(new Date(), "yyyy-MM-dd");
        const existing = await fetchTodayAttendanceIds(todayStr, isDemoMode);
        markedRef.current = new Set(existing);
        setMarkedCount(existing.size);
      } catch (e) {
        console.warn("Could not preload today's attendance", e);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setRunning(true);

      intervalRef.current = setInterval(async () => {
        if (!videoRef.current) return;
        // Compute date fresh on every tick — handles past-midnight scanning.
        const currentDate = format(new Date(), "yyyy-MM-dd");
        const detections = await faceapi
          .detectAllFaces(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions(),
          )
          .withFaceLandmarks()
          .withFaceDescriptors();

        for (const det of detections) {
          const match = matcherRef.current.findBestMatch(det.descriptor);
          if (match.label === "unknown") continue;
          if (markedRef.current.has(match.label)) continue;

          const student = students.find((s) => s.id === match.label);
          if (!student) continue;

          // Reserve immediately to prevent races between concurrent detections.
          markedRef.current.add(student.id);

          try {
            const db = getDb();
            const colName = getCollectionName("attendance", isDemoMode, isRecruiter);

            // Cross-session guard: skip if a record already exists.
            const existing = await getDocs(
              query(
                collection(db, colName),
                where("studentId", "==", student.id),
                where("date", "==", currentDate),
              ),
            );
            if (!existing.empty) {
              setMarkedCount((c) => c + 1);
              continue;
            }

            await addDoc(collection(db, colName), {
              studentId: student.id,
              name: student.name,
              class: student.standard,
              date: currentDate,
              status: "Present",
              method: "face",
              timestamp: serverTimestamp(),
            });
            setMarkedCount((c) => c + 1);
            toast.success(`Marked: ${student.name}`);
          } catch (e) {
            // Roll back the reservation so a transient error can be retried.
            markedRef.current.delete(student.id);
            console.error(e);
          }
        }
      }, 1500);
    } catch (e) {
      toast.error((e as Error).message);
      stop();
    }
  };

  const buildWhatsAppUrl = (student: Student) => {
    const phone = student.parentPhone?.replace(/\D/g, "");
    if (!phone) return null;
    const displayDate = sessionDate
      ? new Date(sessionDate + "T00:00:00").toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })
      : format(new Date(), "dd/MM/yyyy");
    const msg = encodeURIComponent(
      `Dear Parent, ${student.name} of Class ${student.standard} was absent today, ${displayDate}. Please ensure regular attendance. — Student Portal`,
    );
    return `https://wa.me/91${phone}?text=${msg}`;
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Live Scanner</CardTitle>
          <Badge variant="secondary">{markedCount} marked today</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Class selector — only shown when not scanning */}
          {!running && (
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">
                Select Class:
              </label>
              <Select
                value={selectedClass}
                onValueChange={(v) => setSelectedClass(v as ClassId)}
              >
                <SelectTrigger className="w-36 rounded-xl" id="attendance-class-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="8">Class 8</SelectItem>
                  <SelectItem value="9">Class 9</SelectItem>
                  <SelectItem value="10">Class 10</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Currently scanning badge */}
          {running && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-block h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              Scanning <span className="font-semibold text-foreground">Class {selectedClass}</span>
            </div>
          )}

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
              <Button variant="destructive" onClick={stopAndShowAbsentees}>
                <StopCircle className="mr-1 h-4 w-4" /> Stop & See Absentees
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

      {/* ── Absentee Alert Dialog ── */}
      <Dialog open={absenteeDialogOpen} onOpenChange={setAbsenteeDialogOpen}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-xl">📋</span>
              Attendance Saved ✓
            </DialogTitle>
            <DialogDescription>
              {absentStudents.length === 0
                ? `All students in Class ${selectedClass} are present today!`
                : `${absentStudents.length} student${absentStudents.length > 1 ? "s" : ""} absent today in Class ${selectedClass}`}
            </DialogDescription>
          </DialogHeader>

          {absentStudents.length > 0 && (
            <div className="space-y-3 mt-2">
              {absentStudents.map((student) => {
                const waUrl = buildWhatsAppUrl(student);
                return (
                  <div
                    key={student.id}
                    className="flex items-center gap-3 rounded-xl border border-border/60 p-3 bg-muted/30"
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={student.profilePicUrl} />
                      <AvatarFallback className="text-sm font-semibold bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                        {student.name?.[0] ?? "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{student.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Roll #{student.rollNumber || "—"}
                      </p>
                    </div>
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl gap-1.5 text-green-700 border-green-300 hover:bg-green-50 dark:text-green-400 dark:border-green-800 dark:hover:bg-green-950/40"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Notify
                        </Button>
                      </a>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled
                        className="rounded-xl gap-1.5 text-muted-foreground shrink-0"
                        title="Add parent phone number in student profile to enable"
                      >
                        <PhoneOff className="h-3.5 w-3.5" />
                        No phone
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4">
            <Button
              className="w-full rounded-xl"
              onClick={() => setAbsenteeDialogOpen(false)}
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
