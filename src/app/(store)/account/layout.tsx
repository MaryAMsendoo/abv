import { RequireAuth } from "@/components/shared/RequireAuth";

/**
 * Route guard for all /account/* pages.
 * Unauthenticated visitors are redirected to /login.
 */
export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RequireAuth>{children}</RequireAuth>;
}
