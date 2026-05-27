// Student authentication context — completely separate from staff auth-context.tsx.
// Students log in using Roll Number + Date of Birth + Class (no Google/Firebase Auth).
// Session is persisted in sessionStorage (cleared on tab close).
// This context does NOT touch the staff AuthProvider or its state.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Student } from "@/lib/types";

export interface StudentSession {
  studentId: string;
  student: Student;
}

interface StudentAuthContextValue {
  session: StudentSession | null;
  isLoggedIn: boolean;
  /** Login by matching class + rollNumber + dob against the real students collection. */
  login: (classId: string, rollNumber: string, dob: string) => Promise<void>;
  logout: () => void;
}

const StudentAuthContext = createContext<StudentAuthContextValue | null>(null);

const SESSION_KEY = "ghs_student_session";

export function StudentAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StudentSession | null>(null);

  // Restore session from sessionStorage on mount (survives page refresh, not tab close)
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as StudentSession;
        if (parsed?.studentId && parsed?.student) setSession(parsed);
      }
    } catch {
      // Corrupted stored data — ignore and start fresh
    }
  }, []);

  const login = async (classId: string, rollNumber: string, dob: string) => {
    const db = getDb();
    // Always queries the REAL students collection — students have no demo mode
    const snap = await getDocs(
      query(
        collection(db, "students"),
        where("standard", "==", classId),
        where("rollNumber", "==", rollNumber.trim()),
        where("dob", "==", dob),
        limit(1),
      ),
    );
    if (snap.empty) {
      throw new Error(
        "No student found. Please check your Class, Roll Number, and Date of Birth.",
      );
    }
    const student = { id: snap.docs[0].id, ...snap.docs[0].data() } as Student;
    const newSession: StudentSession = { studentId: student.id, student };
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
      } catch (e) {
        console.warn("sessionStorage writing failed, session will not persist across reloads:", e);
      }
    }
    setSession(newSession);
  };

  const logout = () => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {
        console.warn("Failed to remove item from sessionStorage:", e);
      }
    }
    setSession(null);
  };

  return (
    <StudentAuthContext.Provider value={{ session, isLoggedIn: !!session, login, logout }}>
      {children}
    </StudentAuthContext.Provider>
  );
}

export function useStudentAuth() {
  const ctx = useContext(StudentAuthContext);
  if (!ctx) throw new Error("useStudentAuth must be used inside StudentAuthProvider");
  return ctx;
}
