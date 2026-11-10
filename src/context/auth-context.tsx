"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";

export type Account = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  roles: string[];
  permissions: string[];
  /** False until the customer uses the link in their verification email. */
  emailVerified?: boolean;
  /** Two-step login is on (staff). */
  mfaEnabled?: boolean;
  /** A transaction PIN is set (money and staff actions ask for it). */
  pinSet?: boolean;
};

type AuthContextValue = {
  account: Account | null;
  loading: boolean;
  setAccount: (account: Account | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Set once anyone signs in on this device; see hasHadAccount(). */
const HAS_ACCOUNT_KEY = "abv-has-account";

/** True if someone has signed in or registered on this device before. */
export function hasHadAccount(): boolean {
  try {
    return window.localStorage.getItem(HAS_ACCOUNT_KEY) === "1";
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ account: Account }>("/auth/me")
      .then((data) => setAccount(data.account))
      .catch(() => setAccount(null)) // 401 just means "not signed in"
      .finally(() => setLoading(false));
  }, []);

  // Remember that this device has had an account, so first-visit prompts
  // ("Create an account") stay hidden even after signing out.
  useEffect(() => {
    if (!account) return;
    try {
      window.localStorage.setItem(HAS_ACCOUNT_KEY, "1");
    } catch {
      // Private mode or storage blocked: the prompt may show again; harmless.
    }
  }, [account]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setAccount(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ account, loading, setAccount, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}