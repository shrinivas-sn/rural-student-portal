// Data hooks for the Student Portal.
// These ALWAYS read from real (non-demo) Firestore collections.
// They do NOT import useAuth() — students are not staff and have no demo mode.
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Notice } from "@/hooks/use-notices";
import type { TestRecord } from "@/lib/types";

// ── Notices ───────────────────────────────────────────────────────────────────

/**
 * Realtime notice board for students — read-only, always from the real collection.
 * Reuses the same React Query cache key as the staff hook so the subscription
 * is shared when both are mounted (efficient — only one Firestore listener).
 */
export function useStudentNotices() {
  const queryClient = useQueryClient();
  // Same key as the staff live notices — intentional cache sharing
  const key = ["notices", "live"] as const;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const db = getDb();
    const q = query(collection(db, "notices"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice));
        // Pinned notices always on top
        list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        queryClient.setQueryData(key, list);
      },
      (err) => {
        console.error("[student] notices error:", err);
        // Force refetch to propagate query error state to UI
        queryClient.refetchQueries({ queryKey: key });
      },
    );
    return () => unsub();
  }, [queryClient]);

  return useQuery<Notice[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const q = query(collection(db, "notices"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice));
      list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
      return list;
    },
    staleTime: Infinity,
  });
}

// ── Attendance ────────────────────────────────────────────────────────────────

/**
 * Fetch a student's attendance records for a given month.
 * Always reads from the real `attendance` collection.
 * Month format: "yyyy-MM" e.g. "2026-05"
 */
export function useStudentAttendanceForMonth(studentId: string, month: string) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const isPast = !!month && month < currentMonth;

  return useQuery({
    queryKey: ["student-attendance", studentId, month],
    queryFn: async () => {
      const db = getDb();
      // Single-field where query — no composite index needed
      const snap = await getDocs(
        query(collection(db, "attendance"), where("studentId", "==", studentId)),
      );
      // Filter to the requested month client-side (avoids composite index requirement)
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as { id: string; date: string; status: string }))
        .filter((r) => typeof r.date === "string" && r.date.startsWith(month));
    },
    enabled: !!studentId && !!month,
    staleTime: isPast ? Infinity : 30_000,
  });
}

// ── Test Marks ────────────────────────────────────────────────────────────────

/**
 * Fetch all test records for the student's class — always from the real
 * `marks` collection (students have no demo / recruiter mode).
 * Returns the raw TestRecord list ordered newest-first; the UI filters to
 * the records that include this student.
 */
export function useStudentMarks(studentId: string, classId: string) {
  return useQuery<TestRecord[]>({
    queryKey: ["student-marks", classId, studentId],
    queryFn: async () => {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, "marks"), where("classId", "==", classId)),
      );
      const list = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as TestRecord),
      );
      // Newest first by date string (yyyy-MM-dd sorts lexically)
      list.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
      return list;
    },
    enabled: !!studentId && !!classId,
    staleTime: 60_000,
  });
}
