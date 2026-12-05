// admin-hostname.ts — the staff address is admin.<shop domain>. Plain
// function, safe for src/proxy.ts (no React).
export function isAdminHostname(host: string | null | undefined): boolean {
  return Boolean(host && host.split(":")[0]!.toLowerCase().startsWith("admin."));
}
