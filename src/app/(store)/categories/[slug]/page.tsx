import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopCatalog } from "@/components/storefront/catalog/ShopCatalog";
import { filtersFromSearchParams, type CatalogSearchParams } from "@/lib/catalog-filters";
import { fetchStoreCategories } from "@/services/storefrontApi";

export const dynamic = "force-dynamic";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
};

async function findCategory(slug: string) {
  const categories = await fetchStoreCategories();
  return { category: categories.find((item) => item.slug === slug), categories };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { category } = await findCategory(slug);
    if (category) {
      return {
        title: `${category.name} | Attractions by Vera`,
        description: category.description || `Shop ${category.name} at Attractions by Vera.`,
      };
    }
  } catch {
    // Fall through to the default title.
  }
  return { title: "Category | Attractions by Vera" };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const { category, categories } = await findCategory(slug);
  if (!category) notFound();
  const initial = { ...filtersFromSearchParams(await searchParams), category: category.slug };
  return <ShopCatalog categories={categories} fixedCategory={category} initial={initial} />;
}
