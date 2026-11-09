import type { Metadata } from "next";
import { AboutPage } from "@/components/storefront/pages/AboutPage";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about the Attraction by Vera storefront experience.",
};

export default async function AboutRoute() {
  // Real categories; the section hides itself if there are none.
  let categories: PublicCategory[] = [];
  try {
    categories = await fetchStoreCategories();
  } catch {
    categories = [];
  }
  return <AboutPage categories={categories} />;
}
