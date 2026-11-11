import Link from "next/link";
import { CategoryAvatar } from "@/components/storefront/catalog/CategoryAvatar";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import type { PublicCategory } from "@/services/storefrontApi";

/**
 * Every category with products, as round cover photos in a grid, like the
 * category pages of big shopping apps. Empty categories are left out so a
 * tap never lands on an empty page.
 */
export function CategoriesDirectory({ categories, unavailable }: { categories: PublicCategory[]; unavailable: boolean }) {
  const stocked = categories.filter((category) => category.productCount > 0);
  const total = stocked.reduce((sum, category) => sum + category.productCount, 0);

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <StoreBreadcrumb currentPage="Categories" />
        <PageHeading
          action={
            stocked.length > 0 ? (
              <ButtonLink href="/shop" variant="outline">
                See all {total} {total === 1 ? "product" : "products"}
              </ButtonLink>
            ) : undefined
          }
          description="Pick a category to see everything in it."
          eyebrow="Browse"
          title="Shop by category"
        />

        {stocked.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Go to the shop
                </ButtonLink>
              }
              description={
                unavailable
                  ? "Categories didn't load. Please refresh the page in a moment."
                  : "New pieces are coming soon. Check back shortly."
              }
              title={unavailable ? "Something went wrong" : "No categories yet"}
            />
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-3 gap-x-3 gap-y-7 sm:grid-cols-4 sm:gap-x-5 md:grid-cols-5 lg:grid-cols-6">
            {stocked.map((category) => (
              <li key={category.id}>
                <Link
                  className="group flex flex-col items-center gap-2.5 rounded-lg text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-copper"
                  href={`/categories/${category.slug}`}
                  prefetch={false}
                >
                  <CategoryAvatar category={category} className="size-[5.5rem] sm:size-28 lg:size-32" />
                  <span className="grid gap-0.5">
                    <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-brand-copper">
                      {category.name}
                    </span>
                    <span className="text-xs text-muted tabular-nums">
                      {category.productCount} {category.productCount === 1 ? "item" : "items"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </main>
  );
}
