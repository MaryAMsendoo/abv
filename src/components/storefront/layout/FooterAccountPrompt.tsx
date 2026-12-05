"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hasHadAccount, useAuth } from "@/context/auth-context";
import { useIsAdminHost } from "@/lib/admin-host";

/**
 * "Create an account" for first-time visitors only: hidden when signed in,
 * and on any device where someone has signed in or registered before.
 */
export function FooterAccountPrompt() {
  const { account, loading } = useAuth();
  const [returning, setReturning] = useState(true);
  const staffAddress = useIsAdminHost();

  useEffect(() => {
    setReturning(hasHadAccount());
  }, [account]);

  if (loading || account || returning || staffAddress) return null;

  return (
    <Link
      className="mt-4 inline-flex text-sm font-semibold text-brand-gold underline underline-offset-4 hover:text-white"
      href="/register"
    >
      Create an account to track your orders
    </Link>
  );
}
