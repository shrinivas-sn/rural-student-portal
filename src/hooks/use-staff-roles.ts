// Firestore hooks for the Staff Management page.
// staff_roles is NOT demo-prefixed — it is always a real production collection.
// Only Admins should be able to read/write this collection (enforce via Firestore rules).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";

const STAFF_COLLECTION = "staff_roles";

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: "admin" | "teacher";
  addedBy: string;
  addedAt: { toDate: () => Date } | null;
}

/** Fetch all staff members ordered by date added (newest first). */
export function useStaffRoles() {
  return useQuery<StaffMember[]>({
    queryKey: [STAFF_COLLECTION],
    queryFn: async () => {
      const db = getDb();
      const snap = await getDocs(
        query(collection(db, STAFF_COLLECTION), orderBy("addedAt", "desc")),
      );
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as StaffMember));
    },
  });
}

/** Add a new staff member. Throws if email is already registered. */
export function useAddStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      email,
      name,
      role,
      addedBy,
    }: {
      email: string;
      name: string;
      role: "admin" | "teacher";
      addedBy: string;
    }) => {
      const db = getDb();
      const emailLower = email.toLowerCase().trim();
      // Prevent duplicates
      const existing = await getDocs(
        query(collection(db, STAFF_COLLECTION), where("email", "==", emailLower)),
      );
      if (!existing.empty) throw new Error("This email is already registered as staff.");
      await addDoc(collection(db, STAFF_COLLECTION), {
        email: emailLower,
        name: name.trim(),
        role,
        addedBy,
        addedAt: serverTimestamp(),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STAFF_COLLECTION] }),
  });
}

/** Promote or demote a staff member. */
export function useUpdateStaffRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: "admin" | "teacher" }) => {
      const db = getDb();
      await updateDoc(doc(db, STAFF_COLLECTION, id), { role });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STAFF_COLLECTION] }),
  });
}

/** Remove a staff member's access. Cannot remove yourself (enforced in UI). */
export function useRemoveStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const db = getDb();
      await deleteDoc(doc(db, STAFF_COLLECTION, id));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [STAFF_COLLECTION] }),
  });
}
