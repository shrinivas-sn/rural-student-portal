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

export function studentsKey(isDemoMode: boolean) {
  return ["students", isDemoMode ? "demo" : "live"] as const;
}

/** Realtime list of all students. */
export function useStudents() {
  const { isDemoMode } = useAuth();
  const queryClient = useQueryClient();
  const key = studentsKey(isDemoMode);

  // Subscribe to realtime updates and pipe into Query cache.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const db = getDb();
    const colName = getCollectionName("students", isDemoMode);
    const unsub = onSnapshot(
      collection(db, colName),
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as Student,
        );
        queryClient.setQueryData(key, list);
      },
      (err) => console.error("students snapshot error", err),
    );
    return () => unsub();
  }, [isDemoMode, queryClient, key]);

  return useQuery<Student[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
      const snap = await getDocs(collection(db, colName));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Student);
    },
    staleTime: Infinity,
  });
}

export function useStudentById(id: string | null | undefined) {
  const { data: students } = useStudents();
  return students?.find((s) => s.id === id);
}

export function useSaveStudent() {
  const { isDemoMode } = useAuth();
  return useMutation({
    mutationFn: async ({ id, data }: { id?: string | null; data: Partial<Student> }) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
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
  const { isDemoMode } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
      await deleteDoc(doc(db, colName, id));
    },
  });
}

export function useUpdateStudent() {
  const { isDemoMode } = useAuth();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Student> }) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
      await updateDoc(doc(db, colName, id), data);
    },
  });
}

export function usePromoteStudents() {
  const { isDemoMode } = useAuth();
  return useMutation({
    mutationFn: async (students: Student[]) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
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
  const { isDemoMode } = useAuth();
  return useMutation({
    mutationFn: async (rows: Partial<Student>[]) => {
      const db = getDb();
      const colName = getCollectionName("students", isDemoMode);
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

export async function fetchAttendanceForDate(date: string, isDemoMode: boolean) {
  const db = getDb();
  const colName = getCollectionName("attendance", isDemoMode);
  const snap = await getDocs(query(collection(db, colName), where("date", "==", date)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function useAttendanceForDate(date: string) {
  const { isDemoMode } = useAuth();
  return useQuery({
    queryKey: ["attendance", isDemoMode ? "demo" : "live", date],
    queryFn: () => fetchAttendanceForDate(date, isDemoMode),
    enabled: !!date,
  });
}
