import { api } from "@/lib/api";

export type AdminInventoryRecord = {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  /** A barcode printed by the supplier, linked to this item. */
  supplierBarcode: string | null;
  options: string;
  onHand: number;
  reserved: number;
  available: number;
  reorderPoint: number;
  level: "out" | "low" | "healthy";
};

export type AdminInventoryMovement = {
  id: string;
  type: string;
  onHandDelta: number;
  reservedDelta: number;
  note: string | null;
  actorName: string | null;
  createdAt: string;
};

export type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export async function fetchAdminInventory(input: {
  search: string;
  level: "all" | "low" | "out" | "healthy";
  page: number;
  limit: number;
}): Promise<{
  data: AdminInventoryRecord[];
  summary: {
    unitsAvailable: number;
    unitsReserved: number;
    lowStock: number;
    outOfStock: number;
  };
  pagination: Pagination;
}> {
  const query = new URLSearchParams({
    search: input.search,
    level: input.level,
    page: String(input.page),
    limit: String(input.limit),
  });
  return api(`/admin/inventory?${query}`);
}

export async function adjustAdminInventory(input: {
  variantId: string;
  onHand: number;
  note: string;
}): Promise<AdminInventoryRecord & { waitingApproval: boolean }> {
  // Lowering stock (by anyone but the Super Admin) waits for approval: 202.
  const response = await api<{ data: AdminInventoryRecord; pendingApproval?: { requestId: string } }>(
    `/admin/inventory/${encodeURIComponent(input.variantId)}/adjustment`,
    {
      method: "POST",
      body: JSON.stringify({ onHand: input.onHand, note: input.note }),
    },
  );
  return { ...response.data, waitingApproval: Boolean(response.pendingApproval) };
}

export async function fetchAdminInventoryMovements(input: {
  variantId: string;
  page: number;
  limit: number;
}): Promise<{ data: AdminInventoryMovement[]; pagination: Pagination }> {
  const query = new URLSearchParams({
    page: String(input.page),
    limit: String(input.limit),
  });
  return api(
    `/admin/inventory/${encodeURIComponent(input.variantId)}/movements?${query}`,
  );
}
