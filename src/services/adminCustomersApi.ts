import { api } from "@/lib/api";

export type AdminCustomerSummary = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: "active" | "disabled";
  createdAt: string;
  orderCount: number;
  paidTotalKobo: string;
  lastOrderAt: string | null;
};

export type AdminCustomerAddress = {
  id: string;
  recipientName: string;
  recipientPhone: string;
  street: string;
  apartment: string | null;
  city: string;
  state: string;
  postalCode: string | null;
  isDefault: boolean;
};

export type AdminCustomerOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalKobo: string;
  createdAt: string;
};

export type AdminCustomerDetail = AdminCustomerSummary & {
  deliveredOrderCount: number;
  addresses: AdminCustomerAddress[];
  recentOrders: AdminCustomerOrder[];
};

export async function fetchAdminCustomers(input: {
  search: string;
  page: number;
  limit: number;
}): Promise<{
  customers: AdminCustomerSummary[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> {
  const query = new URLSearchParams({
    search: input.search,
    page: String(input.page),
    limit: String(input.limit),
  });
  const response = await api<{
    data: AdminCustomerSummary[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }>(`/admin/customers?${query}`);
  return { customers: response.data, pagination: response.pagination };
}

export async function fetchAdminCustomer(
  customerId: string,
): Promise<AdminCustomerDetail> {
  const { data } = await api<{ data: AdminCustomerDetail }>(
    `/admin/customers/${encodeURIComponent(customerId)}`,
  );
  return data;
}
