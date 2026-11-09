export type ProductVariantGroup = {
  name: string;
  options: string[];
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  image: string;
  imageAlt: string;
  rating: number;
  reviewCount: number;
  variants?: ProductVariantGroup[];
  featured?: boolean;
  isNew?: boolean;
  /** False when every variant is sold out. */
  inStock?: boolean;
};
