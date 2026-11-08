import { api } from "@/lib/api";

export type RealCategory = {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  isVisible?: boolean;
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

export async function listRealProducts(): Promise<RealAdminProduct[]> {
  const { products } = await api<{ products: RealAdminProduct[] }>("/admin/products");
  return products;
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
  images: { url: string; altText: string }[];
  groups: { name: string; options: string[] }[];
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
    })),
    optionGroups: input.groups.map((group) => ({
      name: group.name,
      values: [...new Set(group.options)],
    })),
    variants: combinations(input.groups).map((options, index) => ({
      sku: `${slug.slice(0, 60).toUpperCase()}-${String(index + 1).padStart(2, "0")}`,
      isDefault: index === 0,
      initialStock: stock,
      reorderPoint,
      options,
    })),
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

/** Replaces a product's photos in display order. The first is the main photo. */
export async function replaceProductImages(
  productId: string,
  images: { url: string; altText: string }[],
): Promise<ProductImage[]> {
  const result = await api<{ images: ProductImage[] }>(`/admin/products/${productId}/images`, {
    method: "PUT",
    body: JSON.stringify({ images }),
  });
  return result.images;
}
