import { ProductDetailPage } from "@/components/admin/products/ProductDetailPage";

export default async function AdminProductDetailRoute({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;

  return <ProductDetailPage productId={id} />;
}
