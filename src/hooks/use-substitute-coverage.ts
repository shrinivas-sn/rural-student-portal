/**
 * Substitute Teacher Coverage — data layer.
 *
 * Tracks which teacher covered a class when the regular teacher was absent.
 *
 * ⚠️  `substitute_coverage` is NEVER demo-prefixed.
 *      Like `school_calendar`, this is real school operational data.
 *
 * Firestore document ID = auto-generated.
 * All dates stored as "yyyy-MM-dd" internally.
 */
import { useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { format } from "date-fns";

// Always real — never demo-prefixed.
const COLLECTION = "substitute_coverage";

export interface SubstituteCoverageEntry {
  id: string;
  date: string; // "yyyy-MM-dd"
  class: "8" | "9" | "10";
  substituteName: string;
  createdAt?: unknown;
}

function subCoverageKey(month: string) {
  return ["substitute_coverage", month] as const;
}

// ── useSubstituteCoverage ──────────────────────────────────────────────────────
/**
 * Realtime subscription to all substitute coverage entries for a given month.
 * month format: "yyyy-MM"  e.g. "2026-05"
 * Returns entries sorted newest-first by date.
 */
export function useSubstituteCoverage(month: string) {
  const queryClient = useQueryClient();
  const key = subCoverageKey(month);

  useEffect(() => {
    if (!month) return;
    const db = getDb();
    const monthStart = `${month}-01`;
    const [y, m] = month.split("-").map(Number);
    const nextMonth =
      m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const monthEnd = new Date(nextMonth);
    monthEnd.setDate(monthEnd.getDate() - 1);
    const monthEndStr = format(monthEnd, "yyyy-MM-dd");

    const q = query(
      collection(db, COLLECTION),
      where("date", ">=", monthStart),
      where("date", "<=", monthEndStr),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const entries: SubstituteCoverageEntry[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<SubstituteCoverageEntry, "id">) }))
          .sort((a, b) => b.date.localeCompare(a.date));
        queryClient.setQueryData(key, entries);
      },
      (err) => console.error("[substitute_coverage] snapshot error:", err),
    );
    return () => unsub();
  }, [month, queryClient]);

  return useQuery<SubstituteCoverageEntry[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const monthStart = `${month}-01`;
      const [y, m] = month.split("-").map(Number);
      const nextMonth =
        m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
      const monthEnd = new Date(nextMonth);
      monthEnd.setDate(monthEnd.getDate() - 1);
      const monthEndStr = format(monthEnd, "yyyy-MM-dd");
      const snap = await getDocs(
        query(
          collection(db, COLLECTION),
          where("date", ">=", monthStart),
          where("date", "<=", monthEndStr),
        ),
      );
      return snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SubstituteCoverageEntry, "id">) }))
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    enabled: !!month,
    staleTime: 2 * 60 * 1000,
  });
}

// ── useSaveSubstituteCoverage ──────────────────────────────────────────────────
/**
 * Admin mutation: add a new substitute coverage entry.
 */
export function useSaveSubstituteCoverage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      entry: Omit<SubstituteCoverageEntry, "id" | "createdAt">,
    ) => {
      const db = getDb();
      await addDoc(collection(db, COLLECTION), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    },
    onSuccess: (_, entry) => {
      queryClient.invalidateQueries({ queryKey: subCoverageKey(entry.date.slice(0, 7)) });
    },
  });
}

// ── useDeleteSubstituteCoverage ────────────────────────────────────────────────
/**
 * Admin mutation: delete a substitute coverage entry by document ID.
 */
export function useDeleteSubstituteCoverage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, month }: { id: string; month: string }) => {
      const db = getDb();
      await deleteDoc(doc(db, COLLECTION, id));
      return month;
    },
    onSuccess: (month) => {
      queryClient.invalidateQueries({ queryKey: subCoverageKey(month) });
    },
  });
}
