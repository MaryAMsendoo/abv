import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/storefront/product/ProductDetails";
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

  const backendProduct = await fetchProductDetail(slug).catch(() => null);
  if (backendProduct) {
    return {
      title: backendProduct.name,
      description: backendProduct.description,
    };
  }
  return { title: "Product not found" };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  // Only real catalogue products have pages; demo products are not shown.
  const backendProduct = await fetchProductDetail(slug).catch(() => null);
  if (backendProduct) {
    return <ProductDetails detail={backendProduct} />;
  }

  notFound();
}
