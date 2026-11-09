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
};

type AuthContextValue = {
  account: Account | null;
  loading: boolean;
  setAccount: (account: Account | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ account: Account }>("/auth/me")
      .then((data) => setAccount(data.account))
      .catch(() => setAccount(null)) // 401 just means "not signed in"
      .finally(() => setLoading(false));
  }, []);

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