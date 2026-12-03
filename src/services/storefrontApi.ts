import { api } from "@/lib/api";
import type { Product } from "@/types/product";

// --- Types ---

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  isVisible: boolean;
  /** Staff's cover photo, else the newest product's photo; null when neither exists. */
  imageUrl: string | null;
  /** Published products in the category. */
  productCount: number;
};

/** A running discount set by a Super Admin. */
export type ProductDiscount = { percent: number; endsAt: string };

export type PublicProductSummary = {
  id: string;
  slug: string;
  name: string;
  description: string;
  brand: string | null;
  priceKobo: string;
  /** The price before a running discount; equals priceKobo without one. */
  regularPriceKobo: string;
  discount: ProductDiscount | null;
  /** Units in paid orders that still stand. */
  soldCount: number;
  category: {
    name: string;
    slug: string;
  };
  imageUrl: string | null;
  /** The next photo, swapped in on hover. */
  secondImageUrl?: string | null;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
  inStock: boolean;
  createdAt: string;
  startingPriceNaira: number;
};

export type PublicProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  priceKobo: string;
  /** The price before a running discount; equals priceKobo without one. */
  regularPriceKobo: string;
  discount: ProductDiscount | null;
  /** Units in paid orders that still stand. */
  soldCount: number;
  category: {
    name: string;
    slug: string;
    /** Empty when the category has no size guide. */
    sizeGuide?: string;
  };
  images: Array<{
    id: string;
    url: string;
    altText: string;
    displayOrder: number;
    isPrimary: boolean;
    /** The option value this photo shows (e.g. Colour: Red), if any. */
    option?: { group: string; value: string } | null;
  }>;
  optionGroups: Array<{
    id: string;
    name: string;
    values: string[];
    /** Short notes per choice, e.g. { Brown: "Matte finish" }. */
    notes?: Record<string, string>;
  }>;
  variants: Array<{
    id: string;
    sku: string;
    priceKobo: string;
    regularPriceKobo: string;
    isDefault: boolean;
    availableQuantity: string;
    options: Record<string, string>;
  }>;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
};

export type BackendAddress = {
  id: string;
  userId: string;
  recipientName: string;
  recipientPhone: string;
  street: string;
  apartment: string | null;
  city: string;
  state: string;
  postalCode: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BackendCartItem = {
  variantId: string;
  sku: string;
  unitPriceKobo: string;
  lineTotalKobo: string;
  quantity: number;
  availableQuantity: string;
  /** The choice was switched off, or the product hidden: shown in the cart, can't be ordered. */
  unavailable?: boolean;
  options: Record<string, string>;
  product: {
    id: string;
    slug: string;
    name: string;
    imageUrl: string | null;
  };
};

export type BackendCart = {
  id: string | null;
  items: BackendCartItem[];
  subtotalKobo: string;
};

export type BackendWishlistItem = {
  productId: string;
  name: string;
  slug: string;
  basePriceKobo: string;
  imageUrl: string | null;
  imageAlt: string | null;
  categoryName: string;
  createdAt: string;
};

// --- Catalog API ---

export async function fetchStoreCategories(): Promise<PublicCategory[]> {
  const { categories } = await api<{ categories: PublicCategory[] }>("/categories");
  return categories;
}

export type ProductSort = "newest" | "price_asc" | "price_desc";

export async function fetchStoreProducts(params?: {
  category?: string;
  search?: string;
  sort?: ProductSort;
  /** Whole naira. */
  minPrice?: number;
  /** Whole naira. */
  maxPrice?: number;
  inStock?: boolean;
  /** Only products with a running discount. */
  onSale?: boolean;
  /** Only these products (up to 50), e.g. a saved wishlist. */
  ids?: string[];
  limit?: number;
  cursor?: string;
}): Promise<{ products: PublicProductSummary[]; nextCursor: string | null }> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.search) query.set("q", params.search);
  if (params?.minPrice !== undefined) query.set("minPriceKobo", String(params.minPrice * 100));
  if (params?.maxPrice !== undefined) query.set("maxPriceKobo", String(params.maxPrice * 100));
  if (params?.inStock) query.set("inStock", "true");
  if (params?.onSale) query.set("onSale", "true");
  if (params?.ids?.length) query.set("ids", params.ids.slice(0, 50).join(","));
  if (params?.sort) query.set("sort", params.sort);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.cursor) query.set("cursor", params.cursor);

  const qs = query.toString();
  const endpoint = `/products${qs ? `?${qs}` : ""}`;
  const response = await api<{
    products: Omit<PublicProductSummary, "startingPriceNaira">[];
    page: { nextCursor: string | null; hasMore: boolean };
  }>(endpoint);

  return {
    products: response.products.map(withNaira),
    nextCursor: response.page.nextCursor,
  };
}

function withNaira(p: Omit<PublicProductSummary, "startingPriceNaira">): PublicProductSummary {
  return { ...p, startingPriceNaira: Math.round(Number(p.priceKobo) / 100) };
}

export type ProductHighlights = {
  featured: PublicProductSummary[];
  newArrivals: PublicProductSummary[];
  bestSellers: PublicProductSummary[];
  /** On sale and in stock, the sale ending soonest first. */
  deals: PublicProductSummary[];
};

/** Homepage sections: staff-flagged featured and new, and real best sellers. */
export async function fetchProductHighlights(): Promise<ProductHighlights> {
  type Raw = Omit<PublicProductSummary, "startingPriceNaira">;
  const data = await api<{ featured: Raw[]; newArrivals: Raw[]; bestSellers: Raw[]; deals?: Raw[] }>("/products/highlights");
  return {
    featured: data.featured.map(withNaira),
    newArrivals: data.newArrivals.map(withNaira),
    bestSellers: data.bestSellers.map(withNaira),
    deals: (data.deals ?? []).map(withNaira),
  };
}

/** Turns an API product into what the product cards show. */
export function toProductCard(p: PublicProductSummary): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.category.slug,
    price: p.startingPriceNaira,
    compareAtPrice: p.discount ? Math.round(Number(p.regularPriceKobo) / 100) : undefined,
    saleEndsAt: p.discount?.endsAt,
    soldCount: p.soldCount,
    image: p.imageUrl ?? "/assets/abv-logo.png",
    hoverImage: p.secondImageUrl ?? undefined,
    imageAlt: p.name,
    rating: p.rating,
    reviewCount: p.reviewCount,
    featured: p.isFeatured,
    isNew: p.isNew,
    inStock: p.inStock,
  };
}

export async function fetchProductDetail(slug: string): Promise<PublicProductDetail | null> {
  try {
    const { product } = await api<{ product: PublicProductDetail }>(`/products/${slug}`);
    return product;
  } catch {
    return null;
  }
}

// --- Account & Addresses API ---

export async function fetchCustomerProfile() {
  return api<{
    account: {
      id: string;
      email: string;
      fullName: string;
      phone: string | null;
      roles: string[];
      /** When the account was created. */
      memberSince?: string | null;
      emailVerified?: boolean;
    };
  }>("/account");
}

export async function updateCustomerProfile(input: {
  fullName?: string;
  phone?: string;
}) {
  return api<{
    account: {
      id: string;
      email: string;
      fullName: string;
      phone: string | null;
      roles: string[];
      /** When the account was created. */
      memberSince?: string | null;
      emailVerified?: boolean;
    };
  }>("/account", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function fetchCustomerAddresses(): Promise<BackendAddress[]> {
  const { addresses } = await api<{ addresses: BackendAddress[] }>("/account/addresses");
  return addresses;
}

export async function createCustomerAddress(input: {
  recipientName: string;
  recipientPhone: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode?: string;
  isDefault?: boolean;
}): Promise<BackendAddress> {
  const { address } = await api<{ address: BackendAddress }>("/account/addresses", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return address;
}

export async function updateCustomerAddress(
  addressId: string,
  input: {
    recipientName?: string;
    recipientPhone?: string;
    street?: string;
    apartment?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  },
): Promise<BackendAddress> {
  const { address } = await api<{ address: BackendAddress }>(
    `/account/addresses/${addressId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return address;
}

export async function deleteCustomerAddress(addressId: string): Promise<void> {
  await api(`/account/addresses/${addressId}`, { method: "DELETE" });
}

export async function setDefaultCustomerAddress(addressId: string): Promise<void> {
  await api(`/account/addresses/${addressId}/default`, { method: "PUT" });
}

// --- Cart API ---

export async function fetchCustomerCart(): Promise<BackendCart> {
  const { cart } = await api<{ cart: BackendCart }>("/cart");
  return cart;
}

export async function setCustomerCartItem(
  variantId: string,
  quantity: number,
): Promise<BackendCart> {
  const { cart } = await api<{ cart: BackendCart }>(`/cart/items/${variantId}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });
  return cart;
}

/** Removes a line, then returns the cart as it is now (the DELETE itself has no body). */
export async function removeCustomerCartItem(variantId: string): Promise<BackendCart> {
  await api(`/cart/items/${encodeURIComponent(variantId)}`, { method: "DELETE" });
  return fetchCustomerCart();
}

export async function clearCustomerCart(): Promise<void> {
  await api("/cart", { method: "DELETE" });
}

// --- Wishlist API ---

export async function fetchCustomerWishlist(): Promise<BackendWishlistItem[]> {
  try {
    const { wishlist } = await api<{ wishlist: BackendWishlistItem[] }>("/wishlist");
    return wishlist;
  } catch {
    return [];
  }
}

export async function addCustomerWishlistItem(productId: string): Promise<void> {
  await api(`/wishlist/${productId}`, { method: "PUT" });
}

export async function removeCustomerWishlistItem(productId: string): Promise<void> {
  await api(`/wishlist/${productId}`, { method: "DELETE" });
}

// --- Delivery, Checkout & Orders API ---

export type DeliveryQuote = {
  state: string;
  city?: string | null;
  feeKobo: number;
  feeNaira: number;
  deliveryZoneId?: string;
  isCustomRate: boolean;
};

export type DeliveryZone = {
  id: string;
  state: string;
  city: string | null;
  feeKobo: number;
  isActive: boolean;
};

export type CheckoutOrderInput = {
  recipientName: string;
  recipientPhone: string;
  recipientEmail?: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode?: string;
  paymentMethod: "paystack" | "bank_transfer";
  expectedTotalKobo: number;
  idempotencyKey: string;
  couponCode?: string;
};

export type CustomerOrderItem = {
  id: string;
  orderId: string;
  productId: string | null;
  variantId: string | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  selectedOptionsSnapshot: Record<string, string>;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
  /** The product's photo, or null if it's no longer in the shop. */
  imageUrl?: string | null;
};

export type CustomerOrder = {
  id: string;
  orderNumber: string;
  userId: string;
  /** "in_store" for a sale recorded at the shop till. */
  channel?: "online" | "in_store";
  status: "pending" | "accepted" | "rejected" | "cancelled" | "on_transit" | "delivered";
  paymentMethod: "paystack" | "bank_transfer" | "cash_on_delivery" | "in_store";
  paymentStatus: "unpaid" | "pending_verification" | "paid" | "failed" | "partially_refunded" | "refunded";
  /** Unpaid online orders are cancelled after this time. */
  paymentExpiresAt?: string | null;
  paidAt?: string | null;
  currency: string;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  discountKobo: number;
  couponCode?: string | null;
  totalKobo: number;
  recipientNameSnapshot: string;
  recipientPhoneSnapshot: string;
  recipientEmailSnapshot: string | null;
  streetSnapshot: string;
  apartmentSnapshot: string | null;
  citySnapshot: string;
  stateSnapshot: string;
  postalCodeSnapshot: string | null;
  paymentReceiptUrl: string | null;
  paystackReference: string | null;
  bankTransferNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: CustomerOrderItem[];
};

export async function fetchDeliveryQuote(
  state: string,
  city?: string,
): Promise<DeliveryQuote> {
  const params = new URLSearchParams({ state });
  if (city) params.set("city", city);
  const { data } = await api<{ data: DeliveryQuote }>(`/delivery/quote?${params.toString()}`);
  return data;
}

export async function fetchDeliveryZones(): Promise<DeliveryZone[]> {
  const { data } = await api<{ data: DeliveryZone[] }>("/delivery/zones");
  return data;
}

/**
 * Places the order. Paying by bank transfer, the receipt goes with it (a
 * form: the order as JSON plus the image), so no order exists without one.
 */
export async function createCheckoutOrder(
  input: CheckoutOrderInput,
  receipt?: { file: File; note?: string },
): Promise<CustomerOrder> {
  let body: string | FormData = JSON.stringify(input);
  if (receipt) {
    body = new FormData();
    body.append(
      "order",
      JSON.stringify({ ...input, ...(receipt.note?.trim() ? { receiptNote: receipt.note.trim() } : {}) }),
    );
    body.append("receipt", receipt.file);
  }
  const { data } = await api<{ data: CustomerOrder }>("/checkout/orders", { method: "POST", body });
  return data;
}

/** ABV's account for bank transfer, shown at checkout; null while bank transfer is off. */
export async function fetchCheckoutBankDetails(): Promise<{
  bankName: string;
  accountName: string;
  accountNumber: string;
} | null> {
  const { data } = await api<{
    data: { bank: { bankName: string; accountName: string; accountNumber: string } | null };
  }>("/checkout/bank-details");
  return data.bank;
}

export async function initializePaystackPayment(
  orderId: string,
  callbackUrl?: string,
): Promise<{ authorizationUrl: string; reference: string; expiresAt: string | null }> {
  const { data } = await api<{
    data: { authorizationUrl: string; reference: string; expiresAt: string | null };
  }>("/payments/paystack/initialize", {
    method: "POST",
    body: JSON.stringify({ orderId, callbackUrl }),
  });
  return data;
}

export type PaymentCheck = {
  orderId: string;
  paid: boolean;
  paymentStatus: string;
  orderStatus: string;
  /** "pending": Paystack is still processing, ask again shortly. */
  outcome:
    | "paid"
    | "already_paid"
    | "pending"
    | "not_completed"
    | "failed"
    | "refund_required"
    | "unknown_reference";
};

/** Asks the store to confirm a Paystack payment with Paystack. */
export async function verifyPaystackPayment(reference: string): Promise<PaymentCheck> {
  const { data } = await api<{ data: PaymentCheck }>("/payments/paystack/verify", {
    method: "POST",
    body: JSON.stringify({ reference }),
  });
  return data;
}

export type CustomerOrdersPage = {
  orders: CustomerOrder[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  /** For the account overview: all orders, and those still on their way. */
  counts: { all: number; active: number };
};

/** A page of the customer's orders, newest first (the server pages them). */
export async function fetchCustomerOrders(
  params: { page?: number; limit?: number; status?: CustomerOrder["status"] } = {},
): Promise<CustomerOrdersPage> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.status) query.set("status", params.status);
  const text = query.toString();
  const result = await api<{
    data: CustomerOrder[];
    pagination: CustomerOrdersPage["pagination"];
    counts: CustomerOrdersPage["counts"];
  }>(`/account/orders${text ? `?${text}` : ""}`);
  return { orders: result.data, pagination: result.pagination, counts: result.counts };
}

export async function fetchCustomerOrder(orderId: string): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/account/orders/${orderId}`);
  return data;
}

export async function cancelCustomerOrder(orderId: string): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/account/orders/${orderId}/cancel`, {
    method: "POST",
  });
  return data;
}

export async function attachCustomerReceipt(
  orderId: string,
  receiptUrl: string,
  note?: string,
): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>(`/account/orders/${orderId}/receipt`, {
    method: "POST",
    body: JSON.stringify({ receiptUrl, note }),
  });
  return data;
}

export type OrderProblems = {
  canReport: boolean;
  reportUntil: string | null;
  problems: {
    id: string;
    message: string;
    status: "open" | "resolved";
    resolution: string | null;
    reportedAt: string;
    resolvedAt: string | null;
  }[];
};

export async function fetchOrderProblems(orderId: string): Promise<OrderProblems> {
  const { data } = await api<{ data: OrderProblems }>(`/account/orders/${orderId}/problems`);
  return data;
}

export async function reportOrderProblem(orderId: string, message: string): Promise<void> {
  await api(`/account/orders/${orderId}/problems`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

/** The sold-out options this customer asked to hear about. */
export async function fetchStockAlerts(): Promise<string[]> {
  const { data } = await api<{ data: { variantIds: string[] } }>("/account/stock-alerts");
  return data.variantIds;
}

/** "Tell me when it's back" for one sold-out option (signed in). */
export async function addStockAlert(variantId: string): Promise<void> {
  await api(`/account/stock-alerts/${encodeURIComponent(variantId)}`, { method: "PUT" });
}

export async function removeStockAlert(variantId: string): Promise<void> {
  await api(`/account/stock-alerts/${encodeURIComponent(variantId)}`, { method: "DELETE" });
}

export type StockAlertDetails = {
  variantId: string;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  options: Record<string, string>;
  createdAt: string;
};

/** The customer's waiting alerts with what each is for (account page). */
export async function fetchStockAlertDetails(): Promise<StockAlertDetails[]> {
  const { data } = await api<{ data: { alerts: StockAlertDetails[] } }>("/account/stock-alerts/details");
  return data.alerts;
}

/** Changes the password; this device stays signed in, others are signed out. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api("/auth/password/change", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}
