// Auth context — mirrors logic in app-code/js/auth.js.
// Default is Demo Mode (isDemoMode=true). Admin mode kicks in only when an
// AUTHORIZED_EMAILS user signs in via Google. Unauthorized sign-ins are
// silently signed out (preserving demo access).
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isAuthorizedEmail } from "@/lib/firebase";
import { toast } from "sonner";

interface AuthContextValue {
  user: User | null;
  isDemoMode: boolean;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u && isAuthorizedEmail(u.email)) {
        setUser(u);
        setIsDemoMode(false);
      } else {
        // Not authorized — sign out quietly and stay in demo mode
        if (u) fbSignOut(auth).catch(() => {});
        setUser(null);
        setIsDemoMode(true);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signIn = async () => {
    const auth = getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const result = await signInWithPopup(auth, provider);
      if (!isAuthorizedEmail(result.user.email)) {
        toast.error("Access denied. Staff only.");
        await fbSignOut(auth);
      } else {
        toast.success(`Welcome, ${result.user.displayName ?? "Admin"}`);
      }
    } catch (e) {
      const err = e as Error;
      toast.error(`Login failed: ${err.message}`);
    }
  };

  const signOut = async () => {
    await fbSignOut(getFirebaseAuth());
    toast.info("Signed out. Switched to Demo Mode.");
  };

  return (
    <AuthContext.Provider value={{ user, isDemoMode, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
