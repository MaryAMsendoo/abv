import { api } from "@/lib/api";

export type CouponScope = "all" | "category" | "products";
export type CouponStatus = "active" | "scheduled" | "expired" | "used_up" | "off";

export type StaffCoupon = {
  id: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  percentOff: number | null;
  amountOffKobo: number | null;
  maxDiscountKobo: number | null;
  minimumSubtotalKobo: number;
  scope: CouponScope;
  categoryId: string | null;
  categoryName: string | null;
  products: Array<{ id: string; name: string }>;
  startsAt: string;
  endsAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number;
  isActive: boolean;
  uses: number;
  discountGivenKobo: number;
  status: CouponStatus;
  createdAt: string;
};

export type CouponInput = {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  percentOff: number | null;
  amountOffKobo: number | null;
  maxDiscountKobo: number | null;
  minimumSubtotalKobo: number;
  scope: CouponScope;
  categoryId: string | null;
  productIds: string[];
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number;
  isActive: boolean;
};

export async function fetchCoupons(): Promise<StaffCoupon[]> {
  const { data } = await api<{ data: StaffCoupon[] }>("/admin/coupons");
  return data;
}

export async function createCoupon(input: CouponInput): Promise<void> {
  await api("/admin/coupons", { method: "POST", body: JSON.stringify(input) });
}

export async function updateCoupon(id: string, input: CouponInput): Promise<void> {
  await api(`/admin/coupons/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(input) });
}

export async function deleteCoupon(id: string): Promise<void> {
  await api(`/admin/coupons/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** Customer: what a code takes off the current cart. Checked again at checkout. */
export async function previewCoupon(code: string): Promise<{ code: string; description: string; discountKobo: number }> {
  const { data } = await api<{ data: { code: string; description: string; discountKobo: number } }>("/cart/coupon", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return data;
}
