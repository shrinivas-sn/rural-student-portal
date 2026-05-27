/**
 * Class Teacher Assignments — data layer.
 *
 * Each class (8, 9, 10) has exactly one document in `class_assignments`
 * with a main teacher and an optional substitute teacher.
 *
 * Document ID = the class number string: "8", "9", "10"
 * This collection is NEVER demo-prefixed — it is real operational data.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";

const COLLECTION = "class_assignments";
const QUERY_KEY = ["class_assignments"] as const;

export type ClassId = "8" | "9" | "10";

export interface ClassAssignment {
  class: ClassId;
  mainTeacherEmail: string;
  mainTeacherName: string;
  substituteEmail: string;
  substituteName: string;
}

// ── useClassAssignments ────────────────────────────────────────────────────────
/** Fetch all 3 class assignment records. */
export function useClassAssignments() {
  return useQuery<ClassAssignment[]>({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const db = getDb();
      const snap = await getDocs(collection(db, COLLECTION));
      return snap.docs.map((d) => ({ class: d.id, ...d.data() } as ClassAssignment));
    },
    staleTime: 5 * 60 * 1000, // 5 min — changes infrequently
  });
}

// ── useSaveClassAssignment ─────────────────────────────────────────────────────
/** Admin mutation: save (upsert) a class assignment. Doc ID = class number. */
export function useSaveClassAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (assignment: ClassAssignment) => {
      const db = getDb();
      await setDoc(doc(db, COLLECTION, assignment.class), assignment);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

// ── fetchMyAssignedClasses ────────────────────────────────────────────────────
/**
 * Given a teacher's email, returns ALL classes they are assigned to.
 * - Main teacher: always 1 class only.
 * - Substitute: can cover multiple classes simultaneously.
 * Returns empty array [] if unassigned (admin or demo — sees everything).
 */
export async function fetchMyAssignedClasses(
  email: string,
): Promise<ClassId[]> {
  if (!email) return [];
  try {
    const db = getDb();
    const snap = await getDocs(collection(db, COLLECTION));
    const emailLower = email.toLowerCase();
    const classes: ClassId[] = [];
    for (const d of snap.docs) {
      const data = d.data() as Omit<ClassAssignment, "class">;
      if (data.mainTeacherEmail?.toLowerCase() === emailLower) {
        // Main teacher — add this class (typically only 1 match)
        classes.push(d.id as ClassId);
      } else if (data.substituteEmail?.toLowerCase() === emailLower) {
        // Substitute — can appear in multiple classes
        classes.push(d.id as ClassId);
      }
    }
    return classes;
  } catch (error) {
    console.error("Failed to fetch assigned classes for email:", email, error);
    throw error;
  }
}
