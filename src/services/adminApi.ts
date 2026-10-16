import {
  findOrFail,
  read,
  request,
  RequestError,
  snapshot,
  timestamp,
  uniqueSlug,
  write,
} from "@/services/mockStore";
import type { ApiResult, AdminSnapshot } from "@/services/mockStore";
import type {
  AdminCategoryRecord,
  AdminCouponRecord,
  AdminOrderStatus,
  AdminOrderRecord,
  AdminProductRecord,
  AdminPromotionRecord,
  AdminPublishState,
  AdminSettingsRecord,
  AdminStockRecord,
  AdminVariantGroup,
} from "@/data/admin/types";

export type ProductDraft = {
  name: string;
  description: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  imageAlt: string;
  variants: AdminVariantGroup[];
  onHand: number;
  reorderPoint: number;
};

export type CreatedProduct = {
  product: AdminProductRecord;
  stock: AdminStockRecord;
};

export function fetchAdminSnapshot(): Promise<ApiResult<AdminSnapshot>> {
  return request(() => snapshot());
}

export function createProduct(input: ProductDraft): Promise<ApiResult<CreatedProduct>> {
  return request(() => {
    const products = read("products");
    const slug = uniqueSlug(input.name, products.map((product) => product.slug));
    const id = uniqueSlug(input.name, products.map((product) => product.id));
    const at = timestamp();

    const product: AdminProductRecord = {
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
      createdAt: at,
      updatedAt: at,
    };

    const stock: AdminStockRecord = {
      productId: id,
      sku: `ABV-${slug.slice(0, 8).toUpperCase()}-0000`,
      onHand: input.onHand,
      reserved: 0,
      reorderPoint: input.reorderPoint,
    };

    write("products", [product, ...products]);
    write("stock", [...read("stock"), stock]);

    return { product, stock };
  });
}

export function updateProduct(
  productId: string,
  patch: Partial<Omit<AdminProductRecord, "id">>,
): Promise<ApiResult<AdminProductRecord>> {
  return request(() => {
    const products = read("products");
    findOrFail(products, productId, "product");

    const next = products.map((product) =>
      product.id === productId
        ? { ...product, ...patch, updatedAt: timestamp() }
        : product,
    );

    return findOrFail(write("products", next), productId, "product");
  });
}

export function setProductPublishState(
  productId: string,
  publishState: AdminPublishState,
): Promise<ApiResult<AdminProductRecord>> {
  return updateProduct(productId, { publishState });
}

export function createCategory(
  input: { name: string; blurb: string },
): Promise<ApiResult<AdminCategoryRecord>> {
  return request(() => {
    const categories = read("categories");
    const slug = uniqueSlug(input.name, categories.map((category) => category.slug));

    const category: AdminCategoryRecord = {
      id: slug,
      name: input.name.trim(),
      slug,
      blurb: input.blurb.trim(),
      visible: false,
    };

    write("categories", [...categories, category]);

    return category;
  });
}

export function updateCategory(
  categoryId: string,
  patch: Partial<Omit<AdminCategoryRecord, "id">>,
): Promise<ApiResult<AdminCategoryRecord>> {
  return request(() => {
    const categories = read("categories");
    findOrFail(categories, categoryId, "category");

    const next = categories.map((category) =>
      category.id === categoryId ? { ...category, ...patch } : category,
    );

    return findOrFail(write("categories", next), categoryId, "category");
  });
}

export function deleteCategory(categoryId: string): Promise<ApiResult<string>> {
  return request(() => {
    const assigned = read("products").filter(
      (product) => product.categoryId === categoryId,
    ).length;

    if (assigned > 0) {
      throw new RequestError(
        "category_not_empty",
        `Move its ${assigned} products to another category first.`,
      );
    }

    write(
      "categories",
      read("categories").filter((category) => category.id !== categoryId),
    );

    return categoryId;
  });
}

export function putStock(
  productId: string,
  patch: Partial<Omit<AdminStockRecord, "productId">>,
): Promise<ApiResult<AdminStockRecord>> {
  return request(() => {
    const stock = read("stock");
    const existing = stock.find((record) => record.productId === productId);

    if (existing) {
      const next = stock.map((record) =>
        record.productId === productId ? { ...record, ...patch } : record,
      );

      const updated = write("stock", next).find((record) => record.productId === productId);

      if (!updated) {
        throw new RequestError("not_found", `No stock record matches product "${productId}".`);
      }

      return updated;
    }

    const created: AdminStockRecord = {
      productId,
      sku: `ABV-${productId.slice(0, 8).toUpperCase()}-0000`,
      onHand: 0,
      reserved: 0,
      reorderPoint: 10,
      ...patch,
    };

    write("stock", [...stock, created]);

    return created;
  });
}

export function setOrderStatus(
  orderId: string,
  status: AdminOrderStatus,
): Promise<ApiResult<AdminOrderRecord>> {
  return request(() => {
    const orders = read("orders");
    const order = findOrFail(orders, orderId, "order");

    if (order.status !== "processing" || order.status === status) {
      throw new RequestError(
        "order_finalised",
        `${order.orderNumber} is ${order.status} and cannot change again.`,
      );
    }

    const next = orders.map((entry) =>
      entry.id === orderId ? { ...entry, status } : entry,
    );

    return findOrFail(write("orders", next), orderId, "order");
  });
}

export function saveCoupon(coupon: AdminCouponRecord): Promise<ApiResult<AdminCouponRecord>> {
  return request(() => {
    const coupons = read("coupons");
    const exists = coupons.some((entry) => entry.id === coupon.id);

    write(
      "coupons",
      exists
        ? coupons.map((entry) => (entry.id === coupon.id ? coupon : entry))
        : [coupon, ...coupons],
    );

    return coupon;
  });
}

export function deleteCoupon(couponId: string): Promise<ApiResult<string>> {
  return request(() => {
    write(
      "coupons",
      read("coupons").filter((coupon) => coupon.id !== couponId),
    );

    return couponId;
  });
}

export function patchCoupon(
  couponId: string,
  patch: Partial<Omit<AdminCouponRecord, "id">>,
): Promise<ApiResult<AdminCouponRecord>> {
  return request(() => {
    const coupons = read("coupons");
    findOrFail(coupons, couponId, "coupon");

    const next = coupons.map((coupon) =>
      coupon.id === couponId ? { ...coupon, ...patch } : coupon,
    );

    return findOrFail(write("coupons", next), couponId, "coupon");
  });
}

export function patchPromotion(
  promotionId: string,
  patch: Partial<Omit<AdminPromotionRecord, "id">>,
): Promise<ApiResult<AdminPromotionRecord>> {
  return request(() => {
    const promotions = read("promotions");
    findOrFail(promotions, promotionId, "promotion");

    const next = promotions.map((promotion) =>
      promotion.id === promotionId ? { ...promotion, ...patch } : promotion,
    );

    return findOrFail(write("promotions", next), promotionId, "promotion");
  });
}

export function updateSettings(
  patch: Partial<Omit<AdminSettingsRecord, "currency">>,
): Promise<ApiResult<AdminSettingsRecord>> {
  return request(() => write("settings", { ...read("settings"), ...patch }));
}
