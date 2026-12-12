import { api } from "@/lib/api";

export type RealCategory = {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  isVisible?: boolean;
  /** Cover photo on the shop's Categories page; null shows the newest product's photo. */
  imageUrl?: string | null;
  /** Shown from product pages in this category, next to the sizes. */
  sizeGuide?: string;
  /** How many products it has (staff list only). */
  productCount?: number;
};

export type RealAdminProduct = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  basePriceKobo: string;
  publicationState: "draft" | "published" | "archived";
  isFeatured: boolean;
  isNew: boolean;
  imageUrl: string | null;
  imageAlt: string | null;
  totalOnHand: number;
  totalReserved: number;
  variantCount: number;
  createdAt: string;
  updatedAt: string;
  /** Super Admin only (costs.view): lowest/highest cost over the colours/sizes, and how many have none. */
  cost?: { minKobo: number | null; maxKobo: number | null; missing: number };
};

export type AdminProductDiscount = {
  percent: number;
  /** Null: it started when it was saved. */
  startsAt: string | null;
  endsAt: string;
  active: boolean;
};

export type AdminProductDetail = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  basePriceKobo: string;
  publicationState: "draft" | "published" | "archived";
  isFeatured: boolean;
  isNew: boolean;
  /** Set by a Super Admin; `active` while it is running. */
  discount?: AdminProductDiscount | null;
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
    priceOverrideKobo: string | null;
    isDefault: boolean;
    isActive: boolean;
    initialStock: string;
    inventory: {
      onHand: number;
      reserved: number;
      available: number;
      reorderPoint: number;
    };
    options: Record<string, string>;
  }>;
  createdAt: string;
  updatedAt: string;
};

export async function fetchAdminProductDetail(
  productId: string,
): Promise<AdminProductDetail> {
  const { product } = await api<{ product: AdminProductDetail }>(
    `/admin/products/${encodeURIComponent(productId)}`,
  );
  return product;
}

export async function listRealCategories(): Promise<RealCategory[]> {
  const { categories } = await api<{ categories: RealCategory[] }>("/admin/categories");
  return categories;
}

export async function createRealCategory(input: {
  name: string;
  slug: string;
  description?: string;
  isVisible?: boolean;
  imageUrl?: string | null;
  sizeGuide?: string;
}): Promise<RealCategory> {
  const { category } = await api<{ category: RealCategory }>("/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return category;
}

export async function updateRealCategory(
  categoryId: string,
  input: {
    name?: string;
    slug?: string;
    description?: string;
    isVisible?: boolean;
    imageUrl?: string | null;
    sizeGuide?: string;
  },
): Promise<RealCategory> {
  const { category } = await api<{ category: RealCategory }>(
    `/admin/categories/${categoryId}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return category;
}

export type ProductListParams = {
  /** Part of the name or slug. */
  search?: string;
  categoryId?: string;
  state?: "draft" | "published" | "archived";
  page?: number;
  /** Up to 100; the server's default is 20. */
  limit?: number;
};

export type ProductListPage = {
  products: RealAdminProduct[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
};

/** A page of products, newest first: the server searches, filters and pages. */
export async function listRealProducts(params: ProductListParams = {}): Promise<ProductListPage> {
  const query = new URLSearchParams();
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.state) query.set("state", params.state);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  const text = query.toString();
  return api<ProductListPage>(`/admin/products${text ? `?${text}` : ""}`);
}

export async function updateRealProduct(
  productId: string,
  patch: {
    name?: string;
    slug?: string;
    description?: string;
    brand?: string | null;
    basePriceKobo?: string;
    publicationState?: "draft" | "published" | "archived";
    isFeatured?: boolean;
    isNew?: boolean;
    categoryId?: string;
  },
): Promise<RealAdminProduct> {
  const { product } = await api<{ product: RealAdminProduct }>(
    `/admin/products/${productId}`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
  return product;
}

export async function uploadProductImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("image", file);
  const { image } = await api<{ image: { key: string; url: string } }>(
    "/admin/uploads/product-image",
    { method: "POST", body },
  );
  return image.url;
}

export type CreateProductInput = {
  name: string;
  description: string;
  brand?: string;
  categoryId: string;
  price: string; // naira, as typed in the form
  /** Uploaded photos in display order; the first is the main photo. */
  images: { url: string; altText: string; option?: { group: string; value: string } | null }[];
  groups: { name: string; options: string[] }[];
  /** Naira price for some variants, keyed by variantLabel(); others use the main price. */
  variantPrices?: Record<string, string>;
  onHand: string;
  reorderPoint: string;
  publicationState: "draft" | "published";
};

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return slug || `product-${Date.now()}`;
}

/** "S / Red" for { Size: "S", Colour: "Red" }, in the groups' order. */
export function variantLabel(groups: { name: string }[], options: Record<string, string>): string {
  return groups.map((group) => options[group.name]).filter(Boolean).join(" / ");
}

/** Whole naira typed in a form, as kobo; undefined when empty or not a price. */
function nairaToKobo(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !/^[0-9]+(\.[0-9]{1,2})?$/.test(trimmed)) return undefined;
  return String(Math.round(Number(trimmed) * 100));
}

function combinations(groups: { name: string; options: string[] }[]) {
  return groups.reduce<Record<string, string>[]>(
    (all, group) =>
      all.flatMap((combo) =>
        [...new Set(group.options)].map((option) => ({ ...combo, [group.name]: option })),
      ),
    [{}],
  );
}

export function buildCreateProductPayload(input: CreateProductInput) {
  const slug = slugify(input.name);
  const stock = Math.max(0, Math.floor(Number(input.onHand) || 0));
  const reorderPoint = Math.max(0, Math.floor(Number(input.reorderPoint) || 0));

  return {
    categoryId: input.categoryId,
    name: input.name.trim(),
    slug,
    description: input.description.trim(),
    ...(input.brand?.trim() ? { brand: input.brand.trim() } : {}),
    basePriceKobo: String(Math.round(Number(input.price) * 100)),
    publicationState: input.publicationState,
    images: input.images.map((image, index) => ({
      url: image.url,
      altText: image.altText.trim() || input.name.trim(),
      isPrimary: index === 0,
      ...(image.option ? { option: image.option } : {}),
    })),
    optionGroups: input.groups.map((group) => ({
      name: group.name,
      values: [...new Set(group.options)],
    })),
    variants: combinations(input.groups).map((options, index) => {
      const basePrice = String(Math.round(Number(input.price) * 100));
      const own = nairaToKobo(input.variantPrices?.[variantLabel(input.groups, options)]);
      return {
        sku: `${slug.slice(0, 60).toUpperCase()}-${String(index + 1).padStart(2, "0")}`,
        isDefault: index === 0,
        initialStock: stock,
        reorderPoint,
        options,
        // Only a different price is stored; the rest follow the main price.
        ...(own && own !== basePrice ? { priceOverrideKobo: own } : {}),
      };
    }),
  };
}

export type CreatedProductResponse = {
  product: {
    id: string;
    name: string;
    slug: string;
    publicationState: string;
    images: { url: string }[];
  };
};

export function createRealProduct(input: CreateProductInput) {
  return api<CreatedProductResponse>("/admin/products", {
    method: "POST",
    body: JSON.stringify(buildCreateProductPayload(input)),
  });
}

export type ProductImage = {
  id: string;
  url: string;
  altText: string;
  displayOrder: number;
  isPrimary: boolean;
};

/**
 * Sets each variant's own price in kobo; null means it sells at the
 * product's main price.
 */
export async function updateVariantPrices(
  productId: string,
  variants: { id: string; priceKobo: string | null }[],
): Promise<void> {
  await api(`/admin/products/${productId}/variant-prices`, {
    method: "PUT",
    body: JSON.stringify({ variants }),
  });
}

/** Replaces a product's photos in display order. The first is the main photo. */
export async function replaceProductImages(
  productId: string,
  images: { url: string; altText: string; option?: { group: string; value: string } | null }[],
): Promise<ProductImage[]> {
  const result = await api<{ images: ProductImage[] }>(`/admin/products/${productId}/images`, {
    method: "PUT",
    body: JSON.stringify({ images }),
  });
  return result.images;
}

/** Puts a product on sale until `endsAt` (Super Admin only). */
export async function setProductDiscount(
  productId: string,
  input: { percent: number; startsAt: string | null; endsAt: string },
): Promise<void> {
  await api(`/admin/products/${encodeURIComponent(productId)}/discount`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

/** Ends a product's sale now (Super Admin only). */
export async function endProductDiscount(productId: string): Promise<void> {
  await api(`/admin/products/${encodeURIComponent(productId)}/discount`, { method: "DELETE" });
}

/**
 * Sets the options a product has now (e.g. add Size after publishing).
 * Returns how many combinations were kept, added (with no stock) and switched off.
 */
export async function replaceProductOptions(
  productId: string,
  optionGroups: Array<{ name: string; values: string[] }>,
): Promise<{ kept: number; added: number; switchedOff: number }> {
  const { data } = await api<{ data: { kept: number; added: number; switchedOff: number } }>(
    `/admin/products/${encodeURIComponent(productId)}/options`,
    { method: "PUT", body: JSON.stringify({ optionGroups }) },
  );
  return data;
}

/**
 * The photo-card editor's save: colours (with notes and prices), sizes and
 * units, all at once. Stock can't go below what open orders hold.
 */
export async function saveProductStockGrid(
  productId: string,
  grid: {
    colours: Array<{ name: string; note: string; priceKobo: string | null }>;
    sizes: string[];
    units: Array<{ colour: string | null; size: string | null; onHand: number }>;
    colourGroup?: string;
    sizeGroup?: string;
  },
): Promise<{ kept: number; added: number; switchedOff: number; waitingApproval?: number }> {
  // Lowered units (by anyone but the Super Admin) wait for approval: waitingApproval counts them.
  const { data } = await api<{ data: { kept: number; added: number; switchedOff: number; waitingApproval?: number } }>(
    `/admin/products/${encodeURIComponent(productId)}/stock-grid`,
    { method: "PUT", body: JSON.stringify(grid) },
  );
  return data;
}
