"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { Rail } from "@/components/storefront/home/Rail";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

// Icons for well-known category names; anything else gets a neutral one.
const CATEGORY_ICONS: Array<[RegExp, IconName]> = [
  [/bag|purse|clutch/i, "package"],
  [/shoe|sneaker|heel|sandal/i, "star"],
  [/women|lady|ladies/i, "user"],
  [/men|gent/i, "user"],
  [/beauty|health|skin|hair/i, "shield"],
  [/eye|glass|sun/i, "search"],
  [/dress|cloth|wear|fashion/i, "tag"],
];

function iconFor(category: PublicCategory): IconName {
  return CATEGORY_ICONS.find(([pattern]) => pattern.test(`${category.name} ${category.slug}`))?.[1] ?? "layers";
}

/** Categories as a row of round icons that slides sideways, like shopping apps. */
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

  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="category-heading" className="border-y border-border py-6 sm:py-8">
      <Rail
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
        {categories.map((category) => (
          <Link
            className="group flex flex-col items-center gap-2 text-center"
            href={`/categories/${category.slug}`}
            key={category.id}
            prefetch={false}
          >
            <span className="grid size-16 place-items-center rounded-full border border-border bg-surface text-foreground transition-colors group-hover:border-brand-copper group-hover:bg-brand-copper group-hover:text-white sm:size-20">
              <Icon className="size-6 sm:size-7" name={iconFor(category)} />
            </span>
            <span className="line-clamp-2 text-xs font-medium text-foreground sm:text-sm">{category.name}</span>
          </Link>
        ))}
      </Rail>
    </section>
  );
}
