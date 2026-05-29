// Firestore hooks for Test Marks (F6).
// Document shape lives in src/lib/types.ts (TestRecord).
// Uses getCollectionName() so demo + recruiter sandboxes stay isolated.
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
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { getCollectionName } from "@/lib/collections";
import { useAuth } from "@/contexts/auth-context";
import type { TestRecord } from "@/lib/types";

function marksKey(isDemoMode: boolean, isRecruiter: boolean) {
  if (isRecruiter) return ["marks", "recruiter"] as const;
  return ["marks", isDemoMode ? "demo" : "live"] as const;
}

/** Realtime list of all test records, newest first.
 *  Teachers with assignedClasses only see their classes (client-side filter). */
export function useTestRecords(classFilter?: string) {
  const { isDemoMode, isRecruiter, role, assignedClasses } = useAuth();
  const queryClient = useQueryClient();
  const key = marksKey(isDemoMode, isRecruiter);

  const filterScope = (list: TestRecord[]) => {
    let scoped = list;
    if (role === "teacher" && assignedClasses.length > 0) {
      scoped = scoped.filter((r) => assignedClasses.includes(r.classId));
    }
    if (classFilter && classFilter !== "_all") {
      scoped = scoped.filter((r) => r.classId === classFilter);
    }
    return scoped;
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const db = getDb();
    const colName = getCollectionName("marks", isDemoMode, isRecruiter);
    const q = query(collection(db, colName), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as TestRecord,
        );
        queryClient.setQueryData(key, filterScope(list));
      },
      (err) => {
        console.error("[marks] snapshot error", err);
        queryClient.refetchQueries({ queryKey: key });
      },
    );
    return () => unsub();
    // See use-notices.ts for why `key` is excluded from deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemoMode, isRecruiter, role, assignedClasses, queryClient, classFilter]);

  return useQuery<TestRecord[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("marks", isDemoMode, isRecruiter);
      const q = query(collection(db, colName), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as TestRecord,
      );
      return filterScope(list);
    },
    staleTime: Infinity,
  });
}

export interface SaveTestPayload {
  id?: string;
  classId: TestRecord["classId"];
  subject: TestRecord["subject"];
  testName: TestRecord["testName"];
  totalMarks: number;
  date: string;
  scores: Record<string, number>;
  absents: string[];
}

export function useSaveTestRecord() {
  const { isDemoMode, isRecruiter, user, role, assignedClasses } = useAuth();
  return useMutation({
    mutationFn: async (payload: SaveTestPayload) => {
      // Teacher class-scope guard
      if (role === "teacher" && assignedClasses.length > 0) {
        if (!assignedClasses.includes(payload.classId)) {
          throw new Error(
            `You can only enter marks for your assigned class${
              assignedClasses.length > 1 ? "es" : ""
            }: ${assignedClasses.join(", ")}.`,
          );
        }
      }
      const db = getDb();
      const colName = getCollectionName("marks", isDemoMode, isRecruiter);
      const { id, ...data } = payload;
      if (id) {
        await updateDoc(doc(db, colName, id), data as Record<string, unknown>);
        return id;
      }
      const ref = await addDoc(collection(db, colName), {
        ...data,
        createdBy: user?.displayName || user?.email?.split("@")[0] || "Staff",
        createdAt: serverTimestamp(),
      });
      return ref.id;
    },
  });
}

export function useDeleteTestRecord() {
  const { isDemoMode, isRecruiter, role } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      if (role !== "admin") {
        throw new Error("Only admins can delete test records.");
      }
      const db = getDb();
      const colName = getCollectionName("marks", isDemoMode, isRecruiter);
      await deleteDoc(doc(db, colName, id));
    },
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

export interface TestStats {
  presentCount: number;
  absentCount: number;
  totalEntered: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  passCount: number;
  passRate: number | null;
}

/** Compute live class stats for a test in progress (or saved). */
export function computeTestStats(
  scores: Record<string, number>,
  absents: string[],
  totalMarks: number,
): TestStats {
  const values = Object.values(scores).filter(
    (v) => typeof v === "number" && !Number.isNaN(v),
  );
  const presentCount = values.length;
  const absentCount = absents.length;
  const totalEntered = presentCount + absentCount;
  if (presentCount === 0) {
    return {
      presentCount: 0,
      absentCount,
      totalEntered,
      average: null,
      highest: null,
      lowest: null,
      passCount: 0,
      passRate: null,
    };
  }
  const sum = values.reduce((a, b) => a + b, 0);
  const average = sum / presentCount;
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const passMark = totalMarks * 0.35;
  const passCount = values.filter((v) => v >= passMark).length;
  const passRate = (passCount / presentCount) * 100;
  return {
    presentCount,
    absentCount,
    totalEntered,
    average,
    highest,
    lowest,
    passCount,
    passRate,
  };
}