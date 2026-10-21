import { api } from "@/lib/api";
import type { CustomerOrder } from "./storefrontApi";

export interface AdminOrdersFilter {
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminOrdersResponse {
  data: CustomerOrder[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function fetchAdminOrders(
  filters: AdminOrdersFilter = {},
): Promise<AdminOrdersResponse> {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    params.set("paymentStatus", filters.paymentStatus);
  }
  if (filters.paymentMethod && filters.paymentMethod !== "all") {
    params.set("paymentMethod", filters.paymentMethod);
  }
  if (filters.search) params.set("search", filters.search);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));

  const qs = params.toString() ? `?${params.toString()}` : "";
  return api<AdminOrdersResponse>(`/admin/orders${qs}`);
}

export async function fetchAdminOrder(orderId: string): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/admin/orders/${orderId}`);
  return data;
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: string,
  note?: string,
): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/admin/orders/${orderId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, note }),
  });
  return data;
}

export async function verifyAdminOrderPayment(orderId: string): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/admin/orders/${orderId}/verify-payment`, {
    method: "PATCH",
  });
  return data;
}
