// auditLogApi.ts — every staff action (Super Admin only), backend GET /admin/audit-log.
import { api } from "@/lib/api";

export type AuditEntry = {
  id: string;
  at: string;
  actor: { userId: string; name: string; email: string };
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
};

export type AuditLog = {
  entries: AuditEntry[];
  total: number;
  actors: Array<{ userId: string; name: string }>;
  actions: string[];
};

export async function fetchAuditLog(filters: { actor: string; action: string; from: string; to: string; page: number; limit: number }): Promise<AuditLog> {
  const query = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
  if (filters.actor) query.set("actor", filters.actor);
  if (filters.action) query.set("action", filters.action);
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  return (await api<{ data: AuditLog }>(`/admin/audit-log?${query}`)).data;
}
