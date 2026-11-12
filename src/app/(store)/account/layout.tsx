import { RequireAuth } from "@/components/shared/RequireAuth";
import { AccountShell } from "@/components/storefront/account/AccountShell";

/**
 * Route guard and shared layout (profile card and account menu) for all /account/* pages.
 * Unauthenticated visitors are redirected to /login.
 */
export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <AccountShell>{children}</AccountShell>
    </RequireAuth>
  );
}
