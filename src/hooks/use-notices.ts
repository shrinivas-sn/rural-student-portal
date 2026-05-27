// Firestore hooks for the notice board.
// Uses getCollectionName() — demo and real data are always separate.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export interface Notice {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  /** "all" = visible to everyone; "8"|"9"|"10" = only that class. Absent = everyone (legacy). */
  targetClass?: "all" | "8" | "9" | "10";
  createdAt: { toDate: () => Date } | null;
  createdBy: string;
}

function noticesKey(isDemoMode: boolean, isRecruiter: boolean) {
  if (isRecruiter) return ["notices", "recruiter"] as const;
  return ["notices", isDemoMode ? "demo" : "live"] as const;
}

/** Realtime list of all notices, newest first (pinned always on top). */
export function useNotices() {
  const { isDemoMode, isRecruiter } = useAuth();
  const queryClient = useQueryClient();
  const key = noticesKey(isDemoMode, isRecruiter);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const db = getDb();
    const colName = getCollectionName("notices", isDemoMode, isRecruiter);
    const q = query(collection(db, colName), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice));
        list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        queryClient.setQueryData(key, list);
      },
      (err) => {
        console.error("notices snapshot error", err);
        // Force refetch to propagate query error state to UI
        queryClient.refetchQueries({ queryKey: key });
      },
    );
    return () => unsub();
    // NOTE: `key` is intentionally excluded — it's a fresh array reference on
    // every render, which would tear down + recreate the Firestore listener
    // before the server sync completes (leaving us stuck on stale IndexedDB
    // cache). `key` is derived from isDemoMode + isRecruiter, so the deps
    // below already cover every case where the subscription must reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemoMode, isRecruiter, queryClient]);

  return useQuery<Notice[]>({
    queryKey: key,
    queryFn: async () => {
      const db = getDb();
      const colName = getCollectionName("notices", isDemoMode, isRecruiter);
      const q = query(collection(db, colName), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notice));
      list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
      return list;
    },
    staleTime: Infinity,
  });
}

export function useAddNotice() {
  const { isDemoMode, isRecruiter, user, role, assignedClasses } = useAuth();
  return useMutation({
    mutationFn: async ({
      title,
      body,
      targetClass = "all",
    }: {
      title: string;
      body: string;
      targetClass?: "all" | "8" | "9" | "10";
    }) => {
      // Guard: teachers with class assignments may only post to their own classes.
      // Admins and unassigned teachers / recruiters can post to any target.
      if (role === "teacher" && assignedClasses.length > 0) {
        if (
          targetClass === "all" ||
          !assignedClasses.includes(targetClass as any)
        ) {
          throw new Error(
            `You can only post notices to your assigned class${
              assignedClasses.length > 1 ? "es" : ""
            }: ${assignedClasses.join(", ")}.`,
          );
        }
      }
      const db = getDb();
      const colName = getCollectionName("notices", isDemoMode, isRecruiter);
      await addDoc(collection(db, colName), {
        title: title.trim(),
        body: body.trim(),
        pinned: false,
        targetClass,
        createdAt: serverTimestamp(),
        createdBy: user?.displayName || user?.email?.split("@")[0] || "Recruiter",
      });
    },
  });
}

export function useDeleteNotice() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const db = getDb();
      const colName = getCollectionName("notices", isDemoMode, isRecruiter);
      await deleteDoc(doc(db, colName, id));
    },
  });
}

export function useTogglePinNotice() {
  const { isDemoMode, isRecruiter } = useAuth();
  return useMutation({
    mutationFn: async ({ id, pinned }: { id: string; pinned: boolean }) => {
      const db = getDb();
      const colName = getCollectionName("notices", isDemoMode, isRecruiter);
      await updateDoc(doc(db, colName, id), { pinned: !pinned });
    },
  });
}
