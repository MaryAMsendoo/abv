import { api } from "@/lib/api";

export type OrderProblem = {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  message: string;
  status: "open" | "resolved";
  resolution: string | null;
  resolvedByName: string | null;
  reportedAt: string;
  resolvedAt: string | null;
};

export async function fetchOrderProblemsQueue(status?: "open" | "resolved"): Promise<OrderProblem[]> {
  const { data } = await api<{ data: OrderProblem[] }>(`/admin/order-problems${status ? `?status=${status}` : ""}`);
  return data;
}

export async function resolveOrderProblem(problemId: string, resolution: string): Promise<void> {
  await api(`/admin/order-problems/${problemId}/resolve`, {
    method: "POST",
    body: JSON.stringify({ resolution }),
  });
}
