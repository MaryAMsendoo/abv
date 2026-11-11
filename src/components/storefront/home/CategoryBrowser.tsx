"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { CategoryAvatar } from "@/components/storefront/catalog/CategoryAvatar";
import { Rail } from "@/components/storefront/home/Rail";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

/** Categories with products, as round icons in a row that slides sideways. */
export function CategoryBrowser({ initial = [] }: { initial?: PublicCategory[] }) {
  // Starts from the categories the page already loaded; never shows made-up ones.
  const [categories, setCategories] = useState<PublicCategory[]>(initial);

  useEffect(() => {
    fetchStoreCategories()
      .then((cats) => {
        if (cats.length > 0) setCategories(cats);
      })
      .catch(() => {});
  }, []);

  const stocked = categories.filter((category) => category.productCount > 0);
  if (stocked.length === 0) return null;

  return (
    <section aria-labelledby="category-heading" className="border-y border-border py-6 sm:py-8">
      <Rail
        actions={
          <Link
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-copper hover:underline"
            href="/categories"
            prefetch={false}
          >
            See all
            <Icon className="size-4" name="arrow-right" />
          </Link>
        }
        heading={
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-brand-copper">
              <span aria-hidden="true" className="h-5 w-1.5 rounded-full bg-brand-copper" />
              Categories
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl" id="category-heading">
              Shop by category
            </h2>
          </>
        }
        itemClassName="w-[5.5rem] sm:w-28"
        label="Categories"
      >
        {stocked.map((category) => (
          <Link
            className="group flex flex-col items-center gap-2 text-center"
            href={`/categories/${category.slug}`}
            key={category.id}
            prefetch={false}
          >
            <CategoryAvatar category={category} photo={false} />
            <span className="line-clamp-2 text-xs font-medium text-foreground sm:text-sm">{category.name}</span>
          </Link>
        ))}
      </Rail>
    </section>
  );
}
