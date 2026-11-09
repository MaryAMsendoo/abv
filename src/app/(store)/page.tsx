import { Container } from "@/components/ui/Container";
import { CategoryBrowser } from "@/components/storefront/home/CategoryBrowser";
import { EyewearBanner } from "@/components/storefront/home/EyewearBanner";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { ProductCollection } from "@/components/storefront/home/ProductCollection";
import { PromotionSection } from "@/components/storefront/home/PromotionSection";
import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";
import { NewArrivalsSection } from "@/components/storefront/home/NewArrivalsSection";
import { EmptyState } from "@/components/ui/EmptyState";
import { fetchStoreCategories, fetchStoreProducts, type PublicCategory } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

function apiToProduct(p: {
  id: string;
  name: string;
  slug: string;
  description: string;
  startingPriceNaira: number;
  imageUrl: string | null;
  category: { name: string; slug: string };
  rating: number;
  reviewCount: number;
}): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.category.slug,
    price: p.startingPriceNaira,
    image: p.imageUrl ?? "/assets/abv-logo.png",
    imageAlt: p.name,
    rating: p.rating,
    reviewCount: p.reviewCount,
    featured: false,
    isNew: false,
  };
}

export default async function StorefrontHomePage() {
  // Only real catalogue products are shown. The demo products in
  // data/products.ts are no longer used as a stand-in.
  let allProducts: Product[] = [];
  let unavailable = false;
  try {
    const result = await fetchStoreProducts({ limit: 12, sort: "newest" });
    allProducts = result.products.map(apiToProduct);
  } catch {
    unavailable = true;
  }
  const hasProducts = allProducts.length > 0;
  // Real, visible categories only (no made-up ones if the API is down).
  let categories: PublicCategory[] = [];
  try {
    categories = await fetchStoreCategories();
  } catch {
    categories = [];
  }

  const featuredProducts = allProducts.filter((p) => p.featured).slice(0, 8);
  const newProducts = allProducts.filter((p) => p.isNew).slice(0, 6);
  // If no featured/new products yet, show all for a non-empty homepage
  const flashSales = featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 8);
  const bestSellers = allProducts.slice(0, 8);

  return (
    <main className="flex-1" id="main-content">
      <Container wide>
        <HeroSection categories={categories} />
        {hasProducts ? (
          <ProductCollection
            eyebrow="Today's selection"
            id="featured-products"
            products={flashSales}
            title="Featured"
          />
        ) : (
          <section aria-label="Products" className="py-8 sm:py-10">
            <EmptyState
              description={
                unavailable
                  ? "We couldn't load our products just now. Please refresh the page in a moment."
                  : "Our new collection is being added. Check back soon."
              }
              title={unavailable ? "Products are taking a moment" : "New pieces are on the way"}
            />
          </section>
        )}
        <CategoryBrowser initial={categories} />
        {hasProducts && (
          <ProductCollection
            eyebrow="This month"
            id="best-sellers"
            products={bestSellers}
            title="Best selling products"
          />
        )}
        <EyewearBanner />
        {hasProducts && (
          <ProductCollection
            eyebrow="Our products"
            id="our-products"
            products={allProducts}
            title="Explore our products"
          />
        )}
        <PromotionSection />
        <NewArrivalsSection products={newProducts.length > 0 ? newProducts : allProducts.slice(0, 4)} />
        <ServiceHighlights />
      </Container>
    </main>
  );
}
