import { ShopCatalog } from "@/components/storefront/catalog/ShopCatalog";
import { categories } from "@/data/categories";

type ShopPageProps = {
  searchParams: Promise<{
    category?: string;
    q?: string;
  }>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const { category: categorySlug, q } = await searchParams;
  const initialCategory =
    categories.find((category) => category.slug === categorySlug)?.id ?? "all";

  return <ShopCatalog initialCategory={initialCategory} initialQuery={q ?? ""} />;
}
