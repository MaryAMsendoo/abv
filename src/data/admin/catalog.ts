import { categories } from "@/data/categories";
import { products } from "@/data/products";
import type {
  AdminCategoryRecord,
  AdminProductRecord,
  AdminStockRecord,
} from "@/data/admin/types";

export const ADMIN_STOREFRONT_ASSETS = [
  { src: "/assets/jacket.png", label: "Satin jacket" },
  { src: "/assets/gucchi-bag.png", label: "Designer duffle bag" },
  { src: "/assets/glass.png", label: "Classic sunglasses" },
  { src: "/assets/shoe.png", label: "Blue running shoe" },
  { src: "/assets/attractive-woman-wearing-hat-posing-black-background.png", label: "Woman in hat" },
] as const;

type AdminProductExtras = {
  publishState: AdminProductRecord["publishState"];
  createdAt: string;
  updatedAt: string;
};

const productExtras: Record<string, AdminProductExtras> = {
  "satin-jacket": {
    publishState: "published",
    createdAt: "2026-07-02T09:20:00.000Z",
    updatedAt: "2026-10-06T14:05:00.000Z",
  },
  "designer-duffle-bag": {
    publishState: "published",
    createdAt: "2026-07-18T11:40:00.000Z",
    updatedAt: "2026-10-09T08:15:00.000Z",
  },
  "classic-sunglasses": {
    publishState: "published",
    createdAt: "2026-08-04T10:05:00.000Z",
    updatedAt: "2026-10-11T16:30:00.000Z",
  },
  "blue-running-shoe": {
    publishState: "published",
    createdAt: "2026-08-22T13:55:00.000Z",
    updatedAt: "2026-10-10T09:45:00.000Z",
  },
};

const draftProducts: AdminProductRecord[] = [
  {
    id: "raffia-sun-hat",
    name: "Raffia Sun Hat",
    slug: "raffia-sun-hat",
    description:
      "A wide-brim raffia hat styled for the summer edit. Awaiting final pricing before it goes live.",
    categoryId: "women",
    price: 28500,
    image: ADMIN_STOREFRONT_ASSETS[4].src,
    imageAlt: "Woman wearing a wide-brim hat against a dark background",
    variants: [{ name: "Size", options: ["S/M", "L/XL"] }],
    publishState: "draft",
    featured: false,
    createdAt: "2026-10-08T12:00:00.000Z",
    updatedAt: "2026-10-11T10:20:00.000Z",
  },
];

export const initialAdminProducts: AdminProductRecord[] = [
  ...products.map((product) => {
    const extras = productExtras[product.id];

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      categoryId: product.categoryId,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      image: product.image,
      imageAlt: product.imageAlt,
      variants: product.variants ?? [],
      publishState: extras.publishState,
      featured: product.featured ?? false,
      createdAt: extras.createdAt,
      updatedAt: extras.updatedAt,
    } satisfies AdminProductRecord;
  }),
  ...draftProducts,
];

export const initialAdminStock: AdminStockRecord[] = [
  { productId: "satin-jacket", sku: "ABV-WMS-0110", onHand: 48, reserved: 6, reorderPoint: 12 },
  { productId: "designer-duffle-bag", sku: "ABV-LFS-0205", onHand: 9, reserved: 2, reorderPoint: 10 },
  { productId: "classic-sunglasses", sku: "ABV-LFS-0312", onHand: 26, reserved: 4, reorderPoint: 15 },
  { productId: "blue-running-shoe", sku: "ABV-SPT-0418", onHand: 14, reserved: 5, reorderPoint: 10 },
  { productId: "raffia-sun-hat", sku: "ABV-WMS-0142", onHand: 0, reserved: 0, reorderPoint: 8 },
];

const categoryBlurbs: Record<string, string> = {
  women: "Tops, jackets and accessories styled for everyday wear.",
  lifestyle: "Bags, eyewear and carry items for travel and weekends.",
  sports: "Trainers and performance-friendly footwear.",
  babies: "Soft pieces sized for the littlest customers.",
  "health-beauty": "Care and beauty additions planned for a later edit.",
  men: "Menswear is being sourced for a future collection.",
};

export const initialAdminCategories: AdminCategoryRecord[] = categories.map(
  (category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    blurb: categoryBlurbs[category.id] ?? "",
    visible: !["babies", "health-beauty", "men"].includes(category.id),
  }),
);

export const SAMPLE_DATA_NOTE =
  "Local management data for this prototype only. Nothing here is a production record.";
