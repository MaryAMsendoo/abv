import { ProductsPage } from "@/components/admin/products/ProductsPage";

export default function AdminNewProductRoute() {
  return <ProductsPage openOnLoad={{ mode: "create" }} />;
}
