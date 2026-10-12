"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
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
  AdminOrderStatus,
  AdminProductRecord,
  AdminPromotionRecord,
  AdminPublishState,
  AdminRoleRecord,
  AdminSettingsRecord,
  AdminStockRecord,
} from "@/data/admin/types";

type AdminStateValue = {
  products: AdminProductRecord[];
  stock: AdminStockRecord[];
  categories: AdminCategoryRecord[];
  orders: AdminOrderRecord[];
  customers: AdminCustomerRecord[];
  coupons: AdminCouponRecord[];
  promotions: AdminPromotionRecord[];
  roles: AdminRoleRecord[];
  settings: AdminSettingsRecord;
  notice: AdminNotice | null;
  dismissNotice: () => void;
  createProduct: (input: ProductDraft) => AdminProductRecord;
  updateProduct: (productId: string, patch: Partial<AdminProductRecord>) => void;
  setProductPublishState: (productId: string, publishState: AdminPublishState) => void;
  createCategory: (input: { name: string; blurb: string }) => void;
  updateCategory: (categoryId: string, patch: Partial<Omit<AdminCategoryRecord, "id">>) => void;
  deleteCategory: (categoryId: string) => void;
  productsInCategory: (categoryId: string) => number;
  setStock: (productId: string, patch: Partial<Omit<AdminStockRecord, "productId">>) => void;
  setOrderStatus: (orderId: string, status: AdminOrderStatus) => void;
  canMoveOrderTo: (order: AdminOrderRecord, status: AdminOrderStatus) => boolean;
  saveCoupon: (coupon: AdminCouponRecord) => void;
  deleteCoupon: (couponId: string) => void;
  toggleCouponActive: (couponId: string) => void;
  togglePromotionActive: (promotionId: string) => void;
  updateSettings: (patch: Partial<AdminSettingsRecord>) => void;
  stockFor: (productId: string) => AdminStockRecord | undefined;
};

export type AdminNotice = {
  tone: "success" | "info";
  message: string;
};

export type ProductDraft = {
  name: string;
  description: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  imageAlt: string;
  variants: AdminProductRecord["variants"];
  onHand: number;
  reorderPoint: number;
};

const AdminStateContext = createContext<AdminStateValue | null>(null);

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueId(base: string, taken: string[]) {
  if (!taken.includes(base)) return base;

  let suffix = 2;
  while (taken.includes(`${base}-${suffix}`)) suffix += 1;

  return `${base}-${suffix}`;
}

function nowStamp() {
  return new Date().toISOString();
}

export function AdminStateProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [products, setProducts] = useState(initialAdminProducts);
  const [stock, setStockState] = useState(initialAdminStock);
  const [categories, setCategories] = useState(initialAdminCategories);
  const [orders, setOrders] = useState(initialAdminOrders);
  const [coupons, setCoupons] = useState(initialAdminCoupons);
  const [promotions, setPromotions] = useState(initialAdminPromotions);
  const [settings, setSettings] = useState(initialAdminSettings);
  const [notice, setNotice] = useState<AdminNotice | null>(null);
  const noticeSequence = useRef(0);

  const announce = useCallback((tone: AdminNotice["tone"], message: string) => {
    noticeSequence.current += 1;
    setNotice({ tone, message });
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const stockFor = useCallback(
    (productId: string) => stock.find((record) => record.productId === productId),
    [stock],
  );

  const createProduct = useCallback(
    (input: ProductDraft) => {
      const takenSlugs = products.map((product) => product.slug);
      const slug = uniqueId(slugify(input.name) || "product", takenSlugs);
      const id = uniqueId(slug, products.map((product) => product.id));
      const stamp = nowStamp();

      const record: AdminProductRecord = {
        id,
        name: input.name.trim(),
        slug,
        description: input.description.trim(),
        categoryId: input.categoryId,
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        image: input.image,
        imageAlt: input.imageAlt.trim(),
        variants: input.variants,
        publishState: "draft",
        featured: false,
        createdAt: stamp,
        updatedAt: stamp,
      };

      setProducts((current) => [record, ...current]);
      setStockState((current) => [
        ...current,
        {
          productId: id,
          sku: `ABV-${slug.slice(0, 8).toUpperCase()}-0000`,
          onHand: input.onHand,
          reserved: 0,
          reorderPoint: input.reorderPoint,
        },
      ]);
      announce("success", `${record.name} saved as a draft.`);

      return record;
    },
    [announce, products],
  );

  const updateProduct = useCallback(
    (productId: string, patch: Partial<AdminProductRecord>) => {
      setProducts((current) =>
        current.map((product) =>
          product.id === productId
            ? { ...product, ...patch, updatedAt: nowStamp() }
            : product,
        ),
      );
      announce("success", "Product details updated.");
    },
    [announce],
  );

  const setProductPublishState = useCallback(
    (productId: string, publishState: AdminPublishState) => {
      const product = products.find((entry) => entry.id === productId);

      setProducts((current) =>
        current.map((entry) =>
          entry.id === productId
            ? { ...entry, publishState, updatedAt: nowStamp() }
            : entry,
        ),
      );
      announce(
        "success",
        `${product?.name ?? "Product"} is now ${publishState}.`,
      );
    },
    [announce, products],
  );

  const productsInCategory = useCallback(
    (categoryId: string) =>
      products.filter((product) => product.categoryId === categoryId).length,
    [products],
  );

  const createCategory = useCallback(
    (input: { name: string; blurb: string }) => {
      const slug = uniqueId(slugify(input.name), categories.map((c) => c.slug));

      setCategories((current) => [
        ...current,
        {
          id: slug,
          name: input.name.trim(),
          slug,
          blurb: input.blurb.trim(),
          visible: false,
        },
      ]);
      announce("success", `${input.name.trim()} added. Hide it until products are ready.`);
    },
    [announce, categories],
  );

  const updateCategory = useCallback(
    (categoryId: string, patch: Partial<Omit<AdminCategoryRecord, "id">>) => {
      setCategories((current) =>
        current.map((entry) => (entry.id === categoryId ? { ...entry, ...patch } : entry)),
      );
      announce("success", "Category updated.");
    },
    [announce],
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      const target = categories.find((entry) => entry.id === categoryId);
      const assigned = productsInCategory(categoryId);

      if (!target || assigned > 0) {
        announce("info", `${target?.name ?? "Category"} still has products, so it was kept.`);
        return;
      }

      setCategories((current) => current.filter((entry) => entry.id !== categoryId));
      announce("success", `${target.name} removed.`);
    },
    [announce, categories, productsInCategory],
  );

  const setStock = useCallback(
    (productId: string, patch: Partial<Omit<AdminStockRecord, "productId">>) => {
      setStockState((current) => {
        const existing = current.find((record) => record.productId === productId);

        if (!existing) {
          return [
            ...current,
            {
              productId,
              sku: `ABV-${productId.slice(0, 8).toUpperCase()}-0000`,
              onHand: 0,
              reserved: 0,
              reorderPoint: 10,
              ...patch,
            },
          ];
        }

        return current.map((record) =>
          record.productId === productId ? { ...record, ...patch } : record,
        );
      });
    },
    [],
  );

  const canMoveOrderTo = useCallback(
    (order: AdminOrderRecord, status: AdminOrderStatus) =>
      order.status === "processing" && order.status !== status,
    [],
  );

  const setOrderStatus = useCallback(
    (orderId: string, status: AdminOrderStatus) => {
      const order = orders.find((entry) => entry.id === orderId);

      if (!order || !canMoveOrderTo(order, status)) {
        announce("info", `${order?.orderNumber ?? "Order"} is finalised and cannot change.`);
        return;
      }

      setOrders((current) =>
        current.map((entry) => (entry.id === orderId ? { ...entry, status } : entry)),
      );
      announce("success", `${order.orderNumber} marked ${status}.`);
    },
    [announce, canMoveOrderTo, orders],
  );

  const saveCoupon = useCallback(
    (coupon: AdminCouponRecord) => {
      setCoupons((current) => {
        const exists = current.some((entry) => entry.id === coupon.id);

        return exists
          ? current.map((entry) => (entry.id === coupon.id ? coupon : entry))
          : [coupon, ...current];
      });
      announce("success", `Coupon ${coupon.code} saved. It is not applied at checkout.`);
    },
    [announce],
  );

  const deleteCoupon = useCallback(
    (couponId: string) => {
      const target = coupons.find((entry) => entry.id === couponId);
      setCoupons((current) => current.filter((entry) => entry.id !== couponId));
      announce("success", `Coupon ${target?.code ?? ""} removed.`);
    },
    [announce, coupons],
  );

  const toggleCouponActive = useCallback(
    (couponId: string) => {
      setCoupons((current) =>
        current.map((entry) =>
          entry.id === couponId ? { ...entry, active: !entry.active } : entry,
        ),
      );
    },
    [],
  );

  const togglePromotionActive = useCallback(
    (promotionId: string) => {
      setPromotions((current) =>
        current.map((entry) =>
          entry.id === promotionId ? { ...entry, active: !entry.active } : entry,
        ),
      );
      announce("success", "Promotion status changed. Storefront creative is unchanged.");
    },
    [announce],
  );

  const updateSettings = useCallback(
    (patch: Partial<AdminSettingsRecord>) => {
      setSettings((current) => ({ ...current, ...patch }));
      announce("success", "Settings saved locally for this session.");
    },
    [announce],
  );

  const value = useMemo<AdminStateValue>(
    () => ({
      products,
      stock,
      categories,
      orders,
      customers: sampleAdminCustomers,
      coupons,
      promotions,
      roles: initialAdminRoles,
      settings,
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
      products,
      stock,
      categories,
      orders,
      coupons,
      promotions,
      settings,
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

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-40 w-[min(28rem,90vw)] -translate-x-1/2 lg:left-[calc(50%+8rem)]"
    >
      <div
        className={`flex items-start gap-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-[var(--shadow-popover)] ${
          notice.tone === "success" ? "border-[#328445]/30" : "border-border"
        }`}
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
