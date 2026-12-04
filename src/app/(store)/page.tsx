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
  // The first product row is what a phone shows first: its first 2 photos load at once.
  const first = deals.length ? "deals" : featured.length ? "featured" : bestSellers.length ? "best" : "latest";
  const lead = (section: typeof first) => (first === section ? 2 : 0);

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
        <DealsSection priorityCount={lead("deals")} products={deals} />
        {featured.length > 0 && (
          <ProductCollection eyebrow="Picked for you" id="featured-products" priorityCount={lead("featured")} products={featured} title="Featured" />
        )}
        {/* Below the first screen: the browser skips laying these out until they're near (abv-defer). */}
        <div className="abv-defer">
          <CategoryBrowser initial={categories} />
        </div>
        {bestSellers.length > 0 && (
          <div className={first === "best" ? "" : "abv-defer"}>
            <ProductCollection
              eyebrow="Last 90 days"
              id="best-sellers"
              priorityCount={lead("best")}
              products={bestSellers}
              title="Best sellers"
            />
          </div>
        )}
        <div className="abv-defer">
          <WideBanner promotion={promotions.wide} />
        </div>
        {hasProducts && (
          <div className={first === "latest" ? "" : "abv-defer"}>
            <ProductCollection eyebrow="Just added" id="our-products" priorityCount={lead("latest")} products={latest} title="Latest products" />
          </div>
        )}
        <div className="abv-defer">
          <PromotionSection tiles={promotions.tiles} />
          <NewArrivalsSection products={newArrivals.slice(0, 6)} />
          <RecentlyViewed />
          <ServiceHighlights />
        </div>
      </Container>
    </main>
  );
}
