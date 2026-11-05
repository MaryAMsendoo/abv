import { Container } from "@/components/ui/Container";
import { CategoryBrowser } from "@/components/storefront/home/CategoryBrowser";
import { EyewearBanner } from "@/components/storefront/home/EyewearBanner";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { ProductCollection } from "@/components/storefront/home/ProductCollection";
import { PromotionSection } from "@/components/storefront/home/PromotionSection";
import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";
import { NewArrivalsSection } from "@/components/storefront/home/NewArrivalsSection";
import { fetchStoreProducts } from "@/services/storefrontApi";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

function apiToProduct(p: {
  id: string;
  name: string;
  slug: string;
  description: string;
  startingPriceNaira: number;
  primaryImage: { url: string; altText: string } | null;
  category: { id: string; name: string; slug: string };
  isFeatured: boolean;
  isNew: boolean;
}): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    categoryId: p.category.id,
    price: p.startingPriceNaira,
    image: p.primaryImage?.url ?? "/assets/abv-logo.png",
    imageAlt: p.primaryImage?.altText ?? p.name,
    rating: 0,
    reviewCount: 0,
    featured: p.isFeatured,
    isNew: p.isNew,
  };
}

// Static fallback products so the homepage renders even with no DB products yet
import { products as staticProducts } from "@/data/products";

export default async function StorefrontHomePage() {
  // Fetch up to 12 products for the homepage, with graceful fallback to static
  let allProducts: Product[] = staticProducts;
  try {
    const result = await fetchStoreProducts({ limit: 12, sort: "newest" });
    if (result.products.length > 0) {
      allProducts = result.products.map(apiToProduct);
    }
  } catch {
    // Backend unavailable — static products shown
  }

  const featuredProducts = allProducts.filter((p) => p.featured).slice(0, 8);
  const newProducts = allProducts.filter((p) => p.isNew).slice(0, 6);
  // If no featured/new products yet, show all for a non-empty homepage
  const flashSales = featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 8);
  const bestSellers = allProducts.slice(0, 8);

  return (
    <main className="flex-1" id="main-content">
      <Container wide>
        <HeroSection />
        <ProductCollection
          eyebrow="Today's selection"
          id="featured-products"
          products={flashSales}
          title="Flash sales"
        />
        <CategoryBrowser />
        <ProductCollection
          eyebrow="This month"
          id="best-sellers"
          products={bestSellers}
          title="Best selling products"
        />
        <EyewearBanner />
        <ProductCollection
          eyebrow="Our products"
          id="our-products"
          products={allProducts}
          title="Explore our products"
        />
        <PromotionSection />
        <NewArrivalsSection products={newProducts.length > 0 ? newProducts : allProducts.slice(0, 4)} />
        <ServiceHighlights />
      </Container>
    </main>
  );
}
