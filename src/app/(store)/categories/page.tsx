import type { Metadata } from "next";
import { CategoriesDirectory } from "@/components/storefront/catalog/CategoriesDirectory";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop by category | Attractions by Vera",
  description: "Browse every category at Attractions by Vera.",
};

export default async function CategoriesRoute() {
  let categories: PublicCategory[] = [];
  let unavailable = false;
  try {
    categories = await fetchStoreCategories();
  } catch {
    unavailable = true;
  }
  return <CategoriesDirectory categories={categories} unavailable={unavailable} />;
}
