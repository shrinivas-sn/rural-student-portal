// Auth context — Role-Based Access Control.
// Role is fetched from the `staff_roles` Firestore collection after sign-in.
// AUTHORIZED_EMAILS in firebase.ts is a bootstrap-only fallback for the very
// first admin login when staff_roles is completely empty.
// Recruiter mode: ?mode=recruiter in URL → hardcoded teacher role, isolated sandbox.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { getFirebaseAuth, getDb, isAuthorizedEmail } from "@/lib/firebase";
import { isRecruiterMode } from "@/hooks/use-recruiter-mode";
import { fetchMyAssignedClasses, type ClassId } from "@/hooks/use-class-assignments";
import { toast } from "sonner";

export type StaffRole = "admin" | "teacher";

interface AuthContextValue {
  user: User | null;
  role: StaffRole | null; // null = demo mode / not logged in
  isDemoMode: boolean;
  isRecruiter: boolean;
  /** Which classes this teacher is assigned to. Empty array = admin or unassigned (sees all). */
  assignedClasses: ClassId[];
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Fetch the signed-in user's role from Firestore ────────────────────────────
// Returns "admin" | "teacher" if the email is in staff_roles.
// Bootstrap: if staff_roles is empty and the email is in AUTHORIZED_EMAILS,
// auto-creates the first admin record (one-time only, then managed via the UI).
// Fail-safe: if Firestore is unreachable, falls back to the AUTHORIZED_EMAILS list.
async function fetchStaffRole(email: string): Promise<StaffRole | null> {
  try {
    const db = getDb();
    const col = collection(db, "staff_roles");
    const emailLower = email.toLowerCase();

    // 1. Look for this email in staff_roles
    const snap = await getDocs(
      query(col, where("email", "==", emailLower), limit(1)),
    );
    if (!snap.empty) {
      const r = snap.docs[0].data().role;
      return r === "admin" || r === "teacher" ? r : "teacher";
    }

    // 2. Bootstrap: if staff_roles is completely empty and this email is
    //    pre-authorized, create the first admin record automatically.
    if (isAuthorizedEmail(email)) {
      const allSnap = await getDocs(col);
      if (allSnap.empty) {
        await addDoc(col, {
          email: emailLower,
          name: email.split("@")[0],
          role: "admin",
          addedBy: "system-bootstrap",
          addedAt: serverTimestamp(),
        });
        return "admin";
      }
    }

    // 3. Not in staff_roles — access denied
    return null;
  } catch (err) {
    console.error("[RBAC] Error fetching staff role:", err);
    // Offline / unreachable: allow AUTHORIZED_EMAILS as admins (fail-safe)
    return isAuthorizedEmail(email) ? "admin" : null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const recruiter = isRecruiterMode();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<StaffRole | null>(recruiter ? "teacher" : null);
  const [isDemoMode, setIsDemoMode] = useState(!recruiter);
  const [assignedClasses, setAssignedClasses] = useState<ClassId[]>([]);
  const [loading, setLoading] = useState(!recruiter); // recruiter skips auth loading

  useEffect(() => {
    // In recruiter mode skip Firebase Auth entirely — no login needed.
    // Recruiters are unassigned teachers — they see all classes (assignedClass = null).
    if (recruiter) return;
    if (typeof window === "undefined") return;
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        if (u && u.email) {
          const fetchedRole = await fetchStaffRole(u.email);
          if (fetchedRole) {
            setUser(u);
            setRole(fetchedRole);
            setIsDemoMode(false);
            // Admins see all classes — only look up assignment for teachers.
            if (fetchedRole === "teacher") {
              const cls = await fetchMyAssignedClasses(u.email);
              setAssignedClasses(cls);
            } else {
              setAssignedClasses([]); // admin sees everything
            }
          } else {
            // Not in staff_roles — sign out quietly, stay in demo mode
            fbSignOut(auth).catch(() => {});
            setUser(null);
            setRole(null);
            setIsDemoMode(true);
            setAssignedClasses([]);
          }
        } else {
          setUser(null);
          setRole(null);
          setIsDemoMode(true);
          setAssignedClasses([]);
        }
      } catch (err) {
        console.error("Auth state change processing failed:", err);
        // Fall back to demo mode / logged out on error to avoid hanging
        setUser(null);
        setRole(null);
        setIsDemoMode(true);
        setAssignedClasses([]);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const signIn = async () => {
    const auth = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const result = await signInWithPopup(auth, provider);
      // onAuthStateChanged handles role-fetch + state update.
      // We do a quick check here only to show the right toast early.
      const fetchedRole = await fetchStaffRole(result.user.email ?? "");
      if (!fetchedRole) {
        toast.error("Access denied. Ask your principal to add your email as staff.");
        await fbSignOut(auth);
      } else {
        toast.success(`Welcome, ${result.user.displayName ?? "Staff"}`);
      }
    } catch (e) {
      const err = e as any;
      if (err?.code !== "auth/popup-closed-by-user") {
        toast.error(`Login failed: ${(err as Error).message}`);
      }
    }
  };

  const signOut = async () => {
    await fbSignOut(getFirebaseAuth());
    setUser(null);
    setRole(null);
    setIsDemoMode(true);
    setAssignedClasses([]);
    toast.info("Signed out. Switched to Demo Mode.");
  };

  return (
    <AuthContext.Provider value={{ user, role, isDemoMode, isRecruiter: recruiter, assignedClasses, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
