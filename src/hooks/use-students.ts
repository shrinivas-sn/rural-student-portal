// TanStack Query hooks over Firestore — preserves dual-mode collection logic.
import { useEffect } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { getCollectionName } from "@/lib/collections";
import { useAuth } from "@/contexts/auth-context";
import type { Student } from "@/lib/types";

export function studentsKey(isDemoMode: boolean, isRecruiter: boolean) {
  if (isRecruiter) return ["students", "recruiter"] as const;
  return ["students", isDemoMode ? "demo" : "live"] as const;
}

/** Realtime list of all students — filtered by assignedClasses for teachers. */
export function useStudents() {
  const { isDemoMode, isRecruiter, role, assignedClasses } = useAuth();
  const queryClient = useQueryClient();
  const key = studentsKey(isDemoMode, isRecruiter);

  // Client-side filter: teachers only see their assigned classes.
  // Empty assignedClasses = admin or unassigned = sees all students.
  const filterByClass = (list: Student[]) =>
    role === "teacher" && assignedClasses.length > 0
      ? list.filter((s) => assignedClasses.includes(s.standard as any))
      : list;

  // Subscribe to realtime updates and pipe into Query cache.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const db = getDb();
    const colName = getCollectionName("students", isDemoMode, isRecruiter);
    const unsub = onSnapshot(
      collection(db, colName),
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as Student,
        );
        queryClient.setQueryData(key, filterByClass(list));
      },
      (err) => console.error("students snapshot error", err),
    );
    return () => unsub();
    // NOTE: `key` is intentionally excluded — see use-notices.ts for the full
    // explanation. It's a fresh array reference each render and would kill
    // the Firestore listener before the server sync completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemoMode, isRecruiter, role, assignedClasses, queryClient]);

  return useQuery<Student[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      const snap = await getDocs(collection(db, colName));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Student);
      return filterByClass(list);
    },
    staleTime: Infinity,
  });
}

export function useStudentById(id: string | null | undefined) {
  const { data: students } = useStudents();
  return students?.find((s) => s.id === id);
}

export function useSaveStudent() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string | null; data: Partial<Student> }) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      if (id) {
        await setDoc(doc(db, colName, id), data, { merge: true });
        return id;
      }
      const ref = await addDoc(collection(db, colName), data);
      return ref.id;
    },
  });
}

export function useDeleteStudent() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      await deleteDoc(doc(db, colName, id));
    },
  });
}

export function useUpdateStudent() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Student> }) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      await updateDoc(doc(db, colName, id), data);
    },
  });
}

export function usePromoteStudents() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async (students: Student[]) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      const batch = writeBatch(db);
      students
        .filter((s) => ["8", "9", "10"].includes(s.standard))
        .forEach((s) => {
          let next: Student["standard"] = s.standard;
          if (s.standard === "10") next = "graduated";
          else if (s.standard === "9") next = "10";
          else if (s.standard === "8") next = "9";
          batch.update(doc(db, colName, s.id), { standard: next });
        });
      await batch.commit();
    },
  });
}

/** Bulk import via CSV. */
export function useBulkAddStudents() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async (rows: Partial<Student>[]) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      const batch = writeBatch(db);
      rows.forEach((row) => {
        const ref = doc(collection(db, colName));
        batch.set(ref, row);
      });
      await batch.commit();
      return rows.length;
    },
  });
}

/** Bulk update existing students — used by the Bulk Edit page. */
export function useBulkUpdateStudents() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async (updates: Array<{ id: string; data: Partial<Student> }>) => {
      if (updates.length === 0) return;
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode, isRecruiter);
      const batch = writeBatch(db);
      updates.forEach(({ id, data }) => {
        batch.update(doc(db, colName, id), data as Record<string, unknown>);
      });
      await batch.commit();
    },
  });
}

export async function fetchAttendanceForDate(date: string, isDemoMode: boolean, isRecruiter = false) {
  const db = getDb();
  const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
  const snap = await getDocs(query(collection(db, colName), where("date", "==", date)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Returns a Set of studentIds that already have an attendance record for the
 * given date. Used by the scanner to prevent duplicate writes even across
 * Stop/Start cycles and page refreshes.
 */
export async function fetchTodayAttendanceIds(
  date: string,
  isDemoMode: boolean,
  isRecruiter = false,
): Promise<Set<string>> {
  const records = await fetchAttendanceForDate(date, isDemoMode, isRecruiter);
  return new Set(
    (records as Array<{ studentId?: string }>)
      .map((r) => r.studentId)
      .filter((id): id is string => typeof id === "string"),
  );
}

function todayString() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function useAttendanceForDate(date: string) {
  const { isDemoMode, isRecruiter } = useAuth();
  const isPast = !!date && date < todayString();
  return useQuery({
    queryKey: ["attendance", isRecruiter ? "recruiter" : isDemoMode ? "demo" : "live", date],
    queryFn: () => fetchAttendanceForDate(date, isDemoMode, isRecruiter),
    enabled: !!date,
    // Past dates never change — avoid refetching on every focus/remount.
    staleTime: isPast ? Infinity : 0,
  });
}

/**
 * Fetches all attendance records for a class in a given month.
 * month format: "yyyy-MM" e.g. "2026-05"
 * Used by the monthly PDF report.
 */
export function useAttendanceForMonth(classId: string, month: string) {
  const { isDemoMode, isRecruiter } = useAuth();
  const currentMonth = todayString().slice(0, 7);
  const isPast = !!month && month < currentMonth;
  return useQuery({
    queryKey: ["attendance-month", isRecruiter ? "recruiter" : isDemoMode ? "demo" : "live", classId, month],
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
      const q =
        classId === "_all"
          ? query(collection(db, colName))
          : query(collection(db, colName), where("class", "==", classId));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as any))
        .filter((r: any) => typeof r.date === "string" && r.date.startsWith(month));
    },
    enabled: !!classId && !!month,
    staleTime: isPast ? Infinity : 30_000,
  });
}

/**
 * Fetches attendance records for a single student in a given month.
 * Aware of demo and recruiter mode.
 * month format: "yyyy-MM" e.g. "2026-05"
 */
export function useStudentAttendanceForMonthStaff(studentId: string, month: string) {
  const { isDemoMode, isRecruiter } = useAuth();
  const currentMonth = todayString().slice(0, 7);
  const isPast = !!month && month < currentMonth;
  return useQuery({
    queryKey: ["student-attendance-staff", isRecruiter ? "recruiter" : isDemoMode ? "demo" : "live", studentId, month],
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("attendance", isDemoMode, isRecruiter);
      const snap = await getDocs(
        query(collection(db, colName), where("studentId", "==", studentId)),
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as { id: string; date: string; status: string }))
        .filter((r) => typeof r.date === "string" && r.date.startsWith(month));
    },
    enabled: !!studentId && !!month,
    staleTime: isPast ? Infinity : 30_000,
  });
}

