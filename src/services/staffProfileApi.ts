// staffProfileApi.ts — a staff member's own record (profile page, dashboard).
import { api } from "@/lib/api";

export type MyTill = {
  id: string;
  businessDay: string;
  openedAt: string;
  closedAt: string | null;
  openingFloatKobo: number;
  sales: number;
  salesKobo: number;
  cashDifferenceKobo: number | null;
  posDifferenceKobo: number | null;
  note: string | null;
};

export type StaffSummary = {
  tills: MyTill[];
  last30Days: { tillsClosed: number; unbalanced: number; shortKobo: number; overKobo: number; sales: number; salesKobo: number };
  today: { sales: number; salesKobo: number };
  shortages: Array<{ businessDay: string; shortKobo: number; note: string | null }>;
  openTill: { id: string; businessDay: string; openedAt: string } | null;
  recentActivity: Array<{ action: string; resourceType: string; at: string }>;
};

export async function fetchMySummary(): Promise<StaffSummary> {
  return (await api<{ data: StaffSummary }>("/admin/me/summary")).data;
}

// Labels for staff actions live in one place, shared with the audit log.
export { activityLabel } from "@/lib/audit-actions";
