import { cookies } from "next/headers";

export type StaffCheck = { kind: "staff" } | { kind: "signed_out" } | { kind: "not_staff" };

const STAFF_ROLES = ["admin", "manager"];

/**
 * Asks the API who owns this request's session, before any admin page is
 * rendered. Only the session cookie is forwarded; the API decides.
 */
export async function checkStaffSession(): Promise<StaffCheck> {
  const jar = await cookies();
  const session = jar.get("__Host-abv_session") ?? jar.get("abv_session");
  if (!session) return { kind: "signed_out" };

  const backend = (process.env.BACKEND_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "");
  const response = await fetch(`${backend}/api/v1/auth/me`, {
    headers: { Cookie: `${session.name}=${session.value}` },
    cache: "no-store",
  });
  if (response.status === 401) return { kind: "signed_out" };
  if (!response.ok) throw new Error(`Could not check the staff session (${response.status}).`);

  const body = (await response.json()) as { account?: { roles?: string[] } };
  const roles = body.account?.roles ?? [];
  return roles.some((role) => STAFF_ROLES.includes(role)) ? { kind: "staff" } : { kind: "not_staff" };
}
