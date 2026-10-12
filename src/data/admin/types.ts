// Admin-scoped records: management-only fields kept out of the shared storefront types.
export type AdminPublishState = "draft" | "published" | "archived";

export type AdminVariantGroup = {
  name: string;
  options: string[];
};

export type AdminProductRecord = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  imageAlt: string;
  variants: AdminVariantGroup[];
  publishState: AdminPublishState;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminStockRecord = {
  productId: string;
  sku: string;
  onHand: number;
  reserved: number;
  reorderPoint: number;
};

export type AdminCategoryRecord = {
  id: string;
  name: string;
  slug: string;
  blurb: string;
  visible: boolean;
};

// Same contract as the storefront: payments are never processed here.
export type AdminOrderStatus = "processing" | "delivered" | "cancelled";

export type AdminPaymentMethod = "card" | "cash-on-delivery";

export type AdminOrderLine = {
  productId: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  variants: Record<string, string>;
};

export type AdminDeliveryAddress = {
  fullName: string;
  street: string;
  city: string;
  state: string;
  phone: string;
};

export type AdminOrderRecord = {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  contactEmail: string;
  lines: AdminOrderLine[];
  delivery: AdminDeliveryAddress;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: AdminOrderStatus;
  paymentMethod: AdminPaymentMethod;
  paymentStatus: "not-processed";
};

// Fictional directory entries only: @example.com addresses, unused phone ranges.
export type AdminCustomerRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
};

export type AdminCouponScope = "all-products" | "category" | "single-product";

export type AdminCouponRecord = {
  id: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  value: number;
  minimumSpend: number;
  scope: AdminCouponScope;
  scopeTarget?: string;
  startsAt: string;
  endsAt: string;
  redemptions: number;
  usageLimit: number;
  active: boolean;
};

export type AdminPromotionRecord = {
  id: string;
  title: string;
  channel: "banner" | "product-badge" | "newsletter";
  couponCode?: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
  note: string;
};

export type AdminRoleRecord = {
  id: string;
  name: string;
  summary: string;
  memberCount: number;
  areas: string[];
};

export type AdminSettingsRecord = {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  streetAddress: string;
  currency: "NGN";
  deliveryFee: number;
  orderNotifications: boolean;
  lowStockAlerts: boolean;
};
