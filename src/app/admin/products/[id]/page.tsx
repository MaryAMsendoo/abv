import { ProductsPage } from "@/components/admin/products/ProductsPage";

export default async function AdminProductDetailRoute({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;

  return <ProductsPage openOnLoad={{ mode: "edit", productId: id }} />;
}
