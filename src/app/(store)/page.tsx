import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { products } from "@/data/products";
import { CategoryBrowser } from "@/components/storefront/home/CategoryBrowser";
import { EyewearBanner } from "@/components/storefront/home/EyewearBanner";
import { HeroSection } from "@/components/storefront/home/HeroSection";
import { ProductCollection } from "@/components/storefront/home/ProductCollection";
import { PromotionSection } from "@/components/storefront/home/PromotionSection";
import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";

const featuredProducts = products.filter((product) => product.featured);
const newProducts = products.filter((product) => product.isNew);

export default function StorefrontHomePage() {
  return (
    <main className="flex-1" id="main-content">
      <Container wide>
        <HeroSection />
        <p className="pb-1 text-xs text-muted">
          Prototype preview: product prices, ratings, and offers are sample data.
        </p>
        <ProductCollection
          eyebrow="Today's selection"
          id="featured-products"
          products={featuredProducts}
          title="Flash sales"
        />
        <CategoryBrowser />
        <ProductCollection
          eyebrow="This month"
          id="best-sellers"
          products={featuredProducts}
          title="Best selling products"
        />
        <EyewearBanner />
        <ProductCollection
          eyebrow="Our products"
          id="our-products"
          products={products}
          title="Explore our products"
        />
        <PromotionSection />
        <section aria-label="New arrivals" className="py-10 sm:py-12">
          <div className="mb-5">
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-brand-copper" />
              Featured
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              New arrivals
            </h2>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {newProducts.map((product) => (
              <li key={product.id}>
                <Link
                  className="group relative flex min-h-52 items-end overflow-hidden rounded-sm bg-surface p-5 transition-shadow hover:shadow-[var(--shadow-card)] sm:min-h-64"
                  href={`/products/${product.slug}`}
                  prefetch={false}
                >
                  <span className="relative z-10 max-w-[72%]">
                    <span className="block text-xs font-medium uppercase tracking-[0.14em] text-brand-copper">
                      New arrival
                    </span>
                    <span className="mt-2 block text-lg font-semibold text-foreground group-hover:text-brand-copper">
                      {product.name}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {product.description}
                    </span>
                  </span>
                  <span className="absolute inset-0">
                    <span className="absolute inset-0 bg-gradient-to-r from-white via-white/85 to-white/5" />
                  </span>
                  <span className="relative ml-auto block h-40 w-2/5 sm:h-48">
                    <Image
                      alt=""
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      fill
                      loading="lazy"
                      sizes="(max-width: 639px) 75vw, (max-width: 1023px) 40vw, 25vw"
                      src={product.image}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <ServiceHighlights />
      </Container>
    </main>
  );
}
