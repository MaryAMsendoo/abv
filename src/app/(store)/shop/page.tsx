import { ShopCatalog } from "@/components/storefront/catalog/ShopCatalog";
import { filtersFromSearchParams, type CatalogSearchParams } from "@/lib/catalog-filters";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

export const dynamic = "force-dynamic";

type ShopPageProps = {
  searchParams: Promise<CatalogSearchParams>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const initial = filtersFromSearchParams(await searchParams);
  // Real, visible categories only; the filter still works without them.
  let categories: PublicCategory[] = [];
  try {
    categories = await fetchStoreCategories();
  } catch {
    categories = [];
  }
  return <ShopCatalog categories={categories} initial={initial} />;
}
