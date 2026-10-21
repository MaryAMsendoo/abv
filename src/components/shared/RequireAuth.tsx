"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";

type RequireAuthProps = {
  children: React.ReactNode;
  /** Path to redirect to after sign in. Defaults to current path. */
  returnUrl?: string;
};

/**
 * Client-side route guard. Redirects unauthenticated users to /login.
 * Shows a loading skeleton while the auth state is being determined.
 */
export function RequireAuth({ children, returnUrl }: RequireAuthProps) {
  const { account, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !account) {
      const destination = returnUrl ?? window.location.pathname;
      router.replace(`/login?returnUrl=${encodeURIComponent(destination)}`);
    }
  }, [account, loading, returnUrl, router]);

  // Auth state is still being determined — show a neutral loading placeholder
  if (loading) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <div className="mx-auto w-full max-w-[var(--content-width)] px-4 sm:px-6 lg:px-8">
          <p aria-busy="true" className="text-sm text-muted">
            Checking your session…
          </p>
        </div>
      </main>
    );
  }

  // Not signed in — redirect is in flight, render nothing
  if (!account) return null;

  return <>{children}</>;
}
