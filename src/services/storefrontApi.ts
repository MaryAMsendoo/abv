import { api } from "@/lib/api";

// --- Types ---

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  isVisible: boolean;
};

export type PublicProductSummary = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  basePriceKobo: string;
  publicationState: "published";
  isFeatured: boolean;
  isNew: boolean;
  primaryImage: {
    url: string;
    altText: string;
  } | null;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  startingPriceNaira: number;
};

export type PublicProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  basePriceKobo: string;
  publicationState: "published";
  isFeatured: boolean;
  isNew: boolean;
  images: Array<{
    id: string;
    url: string;
    altText: string;
    displayOrder: number;
    isPrimary: boolean;
  }>;
  optionGroups: Array<{
    id: string;
    name: string;
    values: string[];
  }>;
  variants: Array<{
    id: string;
    sku: string;
    priceOverrideKobo: string | null;
    isDefault: boolean;
    availableStock: number;
    options: Record<string, string>;
  }>;
  category: {
    id: string;
    name: string;
    slug: string;
  };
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
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  imageUrl: string | null;
  imageAlt: string | null;
  unitPriceKobo: string;
  quantity: number;
  availableStock: number;
  options: Record<string, string>;
};

export type BackendCart = {
  id: string;
  userId: string;
  state: string;
  items: BackendCartItem[];
  subtotalKobo: string;
  itemCount: number;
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

export async function fetchStoreProducts(params?: {
  category?: string;
  search?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  limit?: number;
  cursor?: string;
}): Promise<{ products: PublicProductSummary[]; nextCursor: string | null }> {
  const query = new URLSearchParams();
  if (params?.category) query.set("category", params.category);
  if (params?.search) query.set("search", params.search);
  if (params?.sort) query.set("sort", params.sort);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.cursor) query.set("cursor", params.cursor);

  const qs = query.toString();
  const endpoint = `/products${qs ? `?${qs}` : ""}`;
  const response = await api<{
    products: PublicProductSummary[];
    pageInfo?: { nextCursor: string | null; hasNextPage: boolean };
  }>(endpoint);

  return {
    products: response.products.map((p) => ({
      ...p,
      startingPriceNaira: Math.round(Number(p.basePriceKobo) / 100),
    })),
    nextCursor: response.pageInfo?.nextCursor ?? null,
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

export async function fetchCustomerCart(): Promise<BackendCart | null> {
  try {
    const { cart } = await api<{ cart: BackendCart }>("/cart");
    return cart;
  } catch {
    return null;
  }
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

export async function removeCustomerCartItem(variantId: string): Promise<BackendCart> {
  const { cart } = await api<{ cart: BackendCart }>(`/cart/items/${variantId}`, {
    method: "DELETE",
  });
  return cart;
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
  paymentMethod: "paystack" | "bank_transfer" | "cash_on_delivery";
  paymentReceiptUrl?: string;
  bankTransferNote?: string;
  idempotencyKey?: string;
  items?: Array<{
    productId?: string;
    variantId?: string;
    quantity: number;
  }>;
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
};

export type CustomerOrder = {
  id: string;
  orderNumber: string;
  userId: string;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "on_transit" | "delivered";
  paymentMethod: "paystack" | "bank_transfer" | "cash_on_delivery";
  paymentStatus: "unpaid" | "pending_verification" | "paid" | "failed";
  currency: string;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  discountKobo: number;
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

export async function createCheckoutOrder(
  input: CheckoutOrderInput,
): Promise<CustomerOrder> {
  const { data } = await api<{ data: CustomerOrder }>("/checkout/orders", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data;
}

export async function uploadPaymentReceipt(file: File): Promise<{ url: string; key: string }> {
  const formData = new FormData();
  formData.append("receipt", file);

  const response = await fetch("/api/v1/checkout/upload-receipt", {
    method: "POST",
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody?.error?.message || "Failed to upload payment receipt.");
  }

  const { data } = (await response.json()) as { data: { url: string; key: string } };
  return data;
}

export async function initializePaystackPayment(
  orderId: string,
  callbackUrl?: string,
): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> {
  const { data } = await api<{
    data: { authorizationUrl: string; accessCode: string; reference: string };
  }>("/payments/paystack/initialize", {
    method: "POST",
    body: JSON.stringify({ orderId, callbackUrl }),
  });
  return data;
}

export async function verifyPaystackPayment(
  reference: string,
  orderId?: string,
): Promise<{ verified: boolean; order?: CustomerOrder }> {
  const { data } = await api<{
    data: { verified: boolean; order?: CustomerOrder };
  }>("/payments/paystack/verify", {
    method: "POST",
    body: JSON.stringify({ reference, orderId }),
  });
  return data;
}

export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  try {
    const { data } = await api<{ data: CustomerOrder[] }>("/account/orders");
    return data;
  } catch {
    return [];
  }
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
