import { Container } from "@/components/ui/Container";
import { CategoryBrowser } from "@/components/storefront/home/CategoryBrowser";
import { DealsSection } from "@/components/storefront/home/DealsSection";
import { RecentlyViewed } from "@/components/storefront/home/RecentlyViewed";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { ProductCollection } from "@/components/storefront/home/ProductCollection";
import { PromotionSection } from "@/components/storefront/home/PromotionSection";
import { WideBanner } from "@/components/storefront/home/WideBanner";
import { fetchLivePromotions } from "@/services/promotionsApi";
import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";
import { NewArrivalsSection } from "@/components/storefront/home/NewArrivalsSection";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  fetchProductHighlights,
  fetchStoreCategories,
  fetchStoreProducts,
  toProductCard,
  type ProductHighlights,
  type PublicCategory,
} from "@/services/storefrontApi";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

/**
 * Every section shows real catalogue data and hides itself when empty:
 * Featured and New arrivals follow the flags staff set on each product,
 * Best sellers count real paid orders from the last 90 days. The banner and
 * tiles come from Admin → Promotions.
 */
export default async function StorefrontHomePage() {
  const [latestResult, highlightsResult, categoriesResult, promotionsResult] = await Promise.allSettled([
    fetchStoreProducts({ limit: 12, sort: "newest" }),
    fetchProductHighlights(),
    fetchStoreCategories(),
    fetchLivePromotions(),
  ]);
  const promotions =
    promotionsResult.status === "fulfilled" ? promotionsResult.value : { hero: [], wide: null, tiles: [] };

  const unavailable = latestResult.status === "rejected";
  const latest: Product[] = latestResult.status === "fulfilled" ? latestResult.value.products.map(toProductCard) : [];
  const empty: ProductHighlights = { featured: [], newArrivals: [], bestSellers: [], deals: [] };
  const highlights = highlightsResult.status === "fulfilled" ? highlightsResult.value : empty;
  const categories: PublicCategory[] = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];

  const featured = highlights.featured.map(toProductCard);
  const bestSellers = highlights.bestSellers.map(toProductCard);
  const newArrivals = highlights.newArrivals.map(toProductCard);
  const deals = highlights.deals.map(toProductCard);
  const hasProducts = latest.length > 0;

  return (
    <main className="flex-1" id="main-content">
      <Container wide>
        <HeroSection categories={categories} slides={promotions.hero} />
        {!hasProducts && (
          <section aria-label="Products" className="py-8 sm:py-10">
            <EmptyState
              description={
                unavailable
                  ? "Products didn't load. Please refresh the page in a moment."
                  : "New pieces are coming soon. Check back shortly."
              }
              title={unavailable ? "Products are taking a moment" : "New pieces are on the way"}
            />
          </section>
        )}
        <DealsSection products={deals} />
        {featured.length > 0 && (
          <ProductCollection eyebrow="Picked for you" id="featured-products" products={featured} title="Featured" />
        )}
        <CategoryBrowser initial={categories} />
        {bestSellers.length > 0 && (
          <ProductCollection
            eyebrow="Last 90 days"
            id="best-sellers"
            products={bestSellers}
            title="Best sellers"
          />
        )}
        <WideBanner promotion={promotions.wide} />
        {hasProducts && (
          <ProductCollection eyebrow="Just added" id="our-products" products={latest} title="Latest products" />
        )}
        <PromotionSection tiles={promotions.tiles} />
        <NewArrivalsSection products={newArrivals.slice(0, 6)} />
        <RecentlyViewed />
        <ServiceHighlights />
      </Container>
    </main>
  );
}
