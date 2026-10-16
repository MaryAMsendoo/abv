"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import * as api from "@/services/adminApi";
import type { CreatedProduct, ProductDraft } from "@/services/adminApi";
import type { AdminSnapshot, ApiResult } from "@/services/mockStore";
import type {
  AdminOrderRecord,
  AdminOrderStatus,
  AdminProductRecord,
  AdminPublishState,
  AdminSettingsRecord,
  AdminStockRecord,
} from "@/data/admin/types";

export type { ProductDraft };

export type AdminNotice = {
  tone: "success" | "info" | "error";
  message: string;
};

type AdminStatus = "loading" | "ready" | "error";

type AdminStateValue = {
  status: AdminStatus;
  products: AdminProductRecord[];
  stock: AdminStockRecord[];
  categories: AdminSnapshot["categories"];
  orders: AdminOrderRecord[];
  customers: AdminSnapshot["customers"];
  coupons: AdminSnapshot["coupons"];
  promotions: AdminSnapshot["promotions"];
  roles: AdminSnapshot["roles"];
  settings: AdminSnapshot["settings"];
  notice: AdminNotice | null;
  dismissNotice: () => void;
  createProduct: (input: ProductDraft) => Promise<CreatedProduct | undefined>;
  updateProduct: (
    productId: string,
    patch: Partial<Omit<AdminProductRecord, "id">>,
  ) => Promise<AdminProductRecord | undefined>;
  setProductPublishState: (
    productId: string,
    publishState: AdminPublishState,
  ) => Promise<AdminProductRecord | undefined>;
  createCategory: (
    input: { name: string; blurb: string },
  ) => Promise<AdminSnapshot["categories"][number] | undefined>;
  updateCategory: (
    categoryId: string,
    patch: Partial<Omit<AdminSnapshot["categories"][number], "id">>,
  ) => Promise<AdminSnapshot["categories"][number] | undefined>;
  deleteCategory: (categoryId: string) => Promise<string | undefined>;
  productsInCategory: (categoryId: string) => number;
  setStock: (
    productId: string,
    patch: Partial<Omit<AdminStockRecord, "productId">>,
  ) => Promise<AdminStockRecord | undefined>;
  setOrderStatus: (
    orderId: string,
    status: AdminOrderStatus,
  ) => Promise<AdminOrderRecord | undefined>;
  canMoveOrderTo: (order: AdminOrderRecord, status: AdminOrderStatus) => boolean;
  saveCoupon: (coupon: AdminSnapshot["coupons"][number]) => Promise<unknown>;
  deleteCoupon: (couponId: string) => Promise<unknown>;
  toggleCouponActive: (couponId: string) => Promise<unknown>;
  togglePromotionActive: (promotionId: string) => Promise<unknown>;
  updateSettings: (patch: Partial<Omit<AdminSettingsRecord, "currency">>) => Promise<unknown>;
  stockFor: (productId: string) => AdminStockRecord | undefined;
};

const emptySnapshot: AdminSnapshot = {
  products: [],
  categories: [],
  stock: [],
  orders: [],
  customers: [],
  coupons: [],
  promotions: [],
  roles: [],
  settings: {
    storeName: "",
    supportEmail: "",
    supportPhone: "",
    streetAddress: "",
    currency: "NGN",
    deliveryFee: 0,
    orderNotifications: false,
    lowStockAlerts: false,
  },
};

const AdminStateContext = createContext<AdminStateValue | null>(null);

export function AdminStateProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [data, setData] = useState<AdminSnapshot>(emptySnapshot);
  const [status, setStatus] = useState<AdminStatus>("loading");
  const [notice, setNotice] = useState<AdminNotice | null>(null);

  useEffect(() => {
    let active = true;

    api.fetchAdminSnapshot().then((result) => {
      if (!active) return;

      if (result.ok) {
        setData(result.data);
        setStatus("ready");
      } else {
        setStatus("error");
        setNotice({ tone: "error", message: result.error.message });
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const commit = useCallback(
    async <T,>(
      request: Promise<ApiResult<T>>,
      apply: (value: T) => void,
      success?: (value: T) => string,
    ): Promise<T | undefined> => {
      const result = await request;

      if (!result.ok) {
        setNotice({ tone: "error", message: result.error.message });
        return undefined;
      }

      apply(result.data);
      if (success) setNotice({ tone: "success", message: success(result.data) });

      return result.data;
    },
    [],
  );

  const createProduct = useCallback(
    (input: ProductDraft) =>
      commit(api.createProduct(input), ({ product, stock }) =>
        setData((current) => ({
          ...current,
          products: [product, ...current.products],
          stock: [...current.stock, stock],
        })),
      ),
    [commit],
  );

  const updateProduct = useCallback(
    (productId: string, patch: Partial<Omit<AdminProductRecord, "id">>) =>
      commit(api.updateProduct(productId, patch), (product) =>
        setData((current) => ({
          ...current,
          products: current.products.map((entry) =>
            entry.id === productId ? product : entry,
          ),
        })),
      ),
    [commit],
  );

  const setProductPublishState = useCallback(
    (productId: string, publishState: AdminPublishState) =>
      commit(
        api.setProductPublishState(productId, publishState),
        (product) =>
          setData((current) => ({
            ...current,
            products: current.products.map((entry) =>
              entry.id === productId ? product : entry,
            ),
          })),
        (product) => `${product.name} is now ${publishState}.`,
      ),
    [commit],
  );

  const createCategory = useCallback(
    (input: { name: string; blurb: string }) =>
      commit(api.createCategory(input), (category) =>
        setData((current) => ({
          ...current,
          categories: [...current.categories, category],
        })),
      ),
    [commit],
  );

  const updateCategory = useCallback(
    (categoryId: string, patch: Partial<Omit<AdminSnapshot["categories"][number], "id">>) =>
      commit(api.updateCategory(categoryId, patch), (category) =>
        setData((current) => ({
          ...current,
          categories: current.categories.map((entry) =>
            entry.id === categoryId ? category : entry,
          ),
        })),
      ),
    [commit],
  );

  const deleteCategory = useCallback(
    (categoryId: string) =>
      commit(api.deleteCategory(categoryId), (removed) =>
        setData((current) => ({
          ...current,
          categories: current.categories.filter((entry) => entry.id !== removed),
        })),
        () => "Category removed.",
      ),
    [commit],
  );

  const setStock = useCallback(
    (productId: string, patch: Partial<Omit<AdminStockRecord, "productId">>) =>
      commit(api.putStock(productId, patch), (record) =>
        setData((current) => ({
          ...current,
          stock: current.stock.some((entry) => entry.productId === productId)
            ? current.stock.map((entry) =>
                entry.productId === productId ? record : entry,
              )
            : [...current.stock, record],
        })),
      ),
    [commit],
  );

  const setOrderStatus = useCallback(
    (orderId: string, nextStatus: AdminOrderStatus) =>
      commit(
        api.setOrderStatus(orderId, nextStatus),
        (order) =>
          setData((current) => ({
            ...current,
            orders: current.orders.map((entry) => (entry.id === orderId ? order : entry)),
          })),
        (order) => `${order.orderNumber} marked ${nextStatus}.`,
      ),
    [commit],
  );

  const saveCoupon = useCallback(
    (coupon: AdminSnapshot["coupons"][number]) =>
      commit(api.saveCoupon(coupon), (saved) =>
        setData((current) => ({
          ...current,
          coupons: current.coupons.some((entry) => entry.id === saved.id)
            ? current.coupons.map((entry) => (entry.id === saved.id ? saved : entry))
            : [saved, ...current.coupons],
        })),
        (saved) => `Coupon ${saved.code} saved. It is not applied at checkout.`,
      ),
    [commit],
  );

  const deleteCoupon = useCallback(
    (couponId: string) =>
      commit(
        api.deleteCoupon(couponId),
        (removed) =>
          setData((current) => ({
            ...current,
            coupons: current.coupons.filter((entry) => entry.id !== removed),
          })),
        () => "Coupon removed.",
      ),
    [commit],
  );

  const toggleCouponActive = useCallback(
    (couponId: string) => {
      const current = data.coupons.find((entry) => entry.id === couponId);

      if (!current) return Promise.resolve(undefined);

      return commit(api.patchCoupon(couponId, { active: !current.active }), (coupon) =>
        setData((state) => ({
          ...state,
          coupons: state.coupons.map((entry) => (entry.id === couponId ? coupon : entry)),
        })),
      );
    },
    [commit, data.coupons],
  );

  const togglePromotionActive = useCallback(
    (promotionId: string) => {
      const current = data.promotions.find((entry) => entry.id === promotionId);

      if (!current) return Promise.resolve(undefined);

      return commit(
        api.patchPromotion(promotionId, { active: !current.active }),
        (promotion) =>
          setData((state) => ({
            ...state,
            promotions: state.promotions.map((entry) =>
              entry.id === promotionId ? promotion : entry,
            ),
          })),
        () => "Promotion status changed. Storefront creative is unchanged.",
      );
    },
    [commit, data.promotions],
  );

  const updateSettings = useCallback(
    (patch: Partial<Omit<AdminSettingsRecord, "currency">>) =>
      commit(api.updateSettings(patch), (settings) =>
        setData((current) => ({ ...current, settings })),
      ),
    [commit],
  );

  const stockFor = useCallback(
    (productId: string) => data.stock.find((record) => record.productId === productId),
    [data.stock],
  );

  const productsInCategory = useCallback(
    (categoryId: string) =>
      data.products.filter((product) => product.categoryId === categoryId).length,
    [data.products],
  );

  const canMoveOrderTo = useCallback(
    (order: AdminOrderRecord, nextStatus: AdminOrderStatus) =>
      order.status === "processing" && order.status !== nextStatus,
    [],
  );

  const value = useMemo<AdminStateValue>(
    () => ({
      status,
      products: data.products,
      stock: data.stock,
      categories: data.categories,
      orders: data.orders,
      customers: data.customers,
      coupons: data.coupons,
      promotions: data.promotions,
      roles: data.roles,
      settings: data.settings,
      notice,
      dismissNotice,
      createProduct,
      updateProduct,
      setProductPublishState,
      createCategory,
      updateCategory,
      deleteCategory,
      productsInCategory,
      setStock,
      setOrderStatus,
      canMoveOrderTo,
      saveCoupon,
      deleteCoupon,
      toggleCouponActive,
      togglePromotionActive,
      updateSettings,
      stockFor,
    }),
    [
      canMoveOrderTo,
      createCategory,
      createProduct,
      data,
      deleteCategory,
      deleteCoupon,
      dismissNotice,
      notice,
      productsInCategory,
      saveCoupon,
      setOrderStatus,
      setProductPublishState,
      setStock,
      stockFor,
      status,
      toggleCouponActive,
      togglePromotionActive,
      updateCategory,
      updateProduct,
      updateSettings,
    ],
  );

  return (
    <AdminStateContext.Provider value={value}>
      {children}
      <AdminNoticeBanner notice={notice} onDismiss={dismissNotice} />
    </AdminStateContext.Provider>
  );
}

function AdminNoticeBanner({
  notice,
  onDismiss,
}: {
  notice: AdminNotice | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;

  const accent =
    notice.tone === "error"
      ? "border-danger/40"
      : notice.tone === "success"
        ? "border-[#328445]/30"
        : "border-border";

  return (
    <div
      aria-live={notice.tone === "error" ? "assertive" : "polite"}
      className="fixed bottom-4 left-1/2 z-40 w-[min(28rem,90vw)] -translate-x-1/2 lg:left-[calc(50%+8rem)]"
    >
      <div
        className={`flex items-start gap-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-[var(--shadow-popover)] ${accent}`}
      >
        <p className="flex-1 text-foreground">{notice.message}</p>
        <button
          aria-label="Dismiss message"
          className="text-muted hover:text-foreground"
          onClick={onDismiss}
          type="button"
        >
          &times;
        </button>
      </div>
    </div>
  );
}

export function useAdminState() {
  const context = useContext(AdminStateContext);

  if (!context) {
    throw new Error("useAdminState must be used inside the admin layout provider.");
  }

  return context;
}
