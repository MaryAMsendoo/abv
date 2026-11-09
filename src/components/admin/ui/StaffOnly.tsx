"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";

const STAFF_ROLES = ["admin", "manager"];

/**
 * The browser-side half of the admin check (the server checks first, in
 * app/admin/layout.tsx). If the session ends or changes while an admin page
 * is open, the admin screens disappear instead of showing to a non-staff user.
 */
export function StaffOnly({ children }: { children: React.ReactNode }) {
  const { account, loading } = useAuth();
  const router = useRouter();
  const isStaff = Boolean(account?.roles.some((role) => STAFF_ROLES.includes(role)));

  useEffect(() => {
    if (loading || isStaff) return;
    router.replace(account ? "/" : "/login?returnUrl=/admin");
  }, [account, isStaff, loading, router]);

  if (loading) {
    return <div aria-busy className="min-h-screen bg-surface-subtle" />;
  }
  return isStaff ? <>{children}</> : null;
}
