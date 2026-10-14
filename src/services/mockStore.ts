import {
  initialAdminCategories,
  initialAdminProducts,
  initialAdminStock,
} from "@/data/admin/catalog";
import { sampleAdminCustomers } from "@/data/admin/customers";
import { initialAdminOrders } from "@/data/admin/orders";
import {
  initialAdminCoupons,
  initialAdminPromotions,
  initialAdminRoles,
  initialAdminSettings,
} from "@/data/admin/marketing";
import type {
  AdminCategoryRecord,
  AdminCouponRecord,
  AdminCustomerRecord,
  AdminOrderRecord,
  AdminProductRecord,
  AdminPromotionRecord,
  AdminRoleRecord,
  AdminSettingsRecord,
  AdminStockRecord,
} from "@/data/admin/types";

export type AdminSnapshot = {
  products: AdminProductRecord[];
  categories: AdminCategoryRecord[];
  stock: AdminStockRecord[];
  orders: AdminOrderRecord[];
  customers: AdminCustomerRecord[];
  coupons: AdminCouponRecord[];
  promotions: AdminPromotionRecord[];
  roles: AdminRoleRecord[];
  settings: AdminSettingsRecord;
};

export type ApiOk<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: { code: string; message: string } };
export type ApiResult<T> = ApiOk<T> | ApiFailure;

export class RequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "RequestError";
  }
}

/**
 * Stand-in for the store API. Every admin read and write goes through here, so
 * replacing the body of `request` and `database` with fetch calls leaves the
 * components untouched.
 */
const database: AdminSnapshot = {
  products: structuredClone(initialAdminProducts),
  categories: structuredClone(initialAdminCategories),
  stock: structuredClone(initialAdminStock),
  orders: structuredClone(initialAdminOrders),
  customers: structuredClone(sampleAdminCustomers),
  coupons: structuredClone(initialAdminCoupons),
  promotions: structuredClone(initialAdminPromotions),
  roles: structuredClone(initialAdminRoles),
  settings: structuredClone(initialAdminSettings),
};

export async function request<T>(handler: () => T): Promise<ApiResult<T>> {
  try {
    return { ok: true, data: handler() };
  } catch (cause) {
    if (cause instanceof RequestError) {
      return { ok: false, error: { code: cause.code, message: cause.message } };
    }

    return {
      ok: false,
      error: { code: "unexpected", message: "The request could not be completed." },
    };
  }
}

export function snapshot(): AdminSnapshot {
  return structuredClone(database);
}

export function read<K extends keyof AdminSnapshot>(key: K): AdminSnapshot[K] {
  return structuredClone(database[key]);
}

export function write<K extends keyof AdminSnapshot>(
  key: K,
  next: AdminSnapshot[K],
): AdminSnapshot[K] {
  (database[key] as AdminSnapshot[K]) = next;

  return structuredClone(next);
}

export function findOrFail<T extends { id: string }>(
  rows: T[],
  id: string,
  label: string,
): T {
  const found = rows.find((row) => row.id === id);

  if (!found) {
    throw new RequestError("not_found", `No ${label} matches id "${id}".`);
  }

  return found;
}

export function uniqueSlug(base: string, taken: string[]) {
  const slug = base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) return "untitled";
  if (!taken.includes(slug)) return slug;

  let suffix = 2;
  while (taken.includes(`${slug}-${suffix}`)) suffix += 1;

  return `${slug}-${suffix}`;
}

export function timestamp() {
  return new Date().toISOString();
}
