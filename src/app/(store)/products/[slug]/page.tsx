import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/storefront/product/ProductDetails";
import { products } from "@/data/products";
import { fetchProductDetail } from "@/services/storefrontApi";

type ProductPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  // Try live backend first
  const backendProduct = await fetchProductDetail(slug).catch(() => null);
  if (backendProduct) {
    return {
      title: backendProduct.name,
      description: backendProduct.description,
    };
  }

  // Fallback to static data
  const staticProduct = products.find((p) => p.slug === slug);
  return {
    title: staticProduct?.name ?? "Product not found",
    description: staticProduct?.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  // 1. Try live backend detail (preferred — includes variants, stock, gallery)
  const backendProduct = await fetchProductDetail(slug).catch(() => null);
  if (backendProduct) {
    return <ProductDetails detail={backendProduct} />;
  }

  // 2. Fallback to static product data (for demo products until catalog is live)
  const staticProduct = products.find((p) => p.slug === slug);
  if (staticProduct) {
    return <ProductDetails product={staticProduct} />;
  }

  notFound();
}
