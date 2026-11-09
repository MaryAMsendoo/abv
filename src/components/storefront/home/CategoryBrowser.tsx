"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { SectionHeading } from "@/components/storefront/home/SectionHeading";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

// Map well-known slugs to icons; unknown categories get a safe default
const CATEGORY_ICONS: Record<string, IconName> = {
  women: "user",
  lifestyle: "layers",
  sports: "package",
  babies: "star",
  "health-beauty": "shield",
  men: "user",
};

const DEFAULT_ICON: IconName = "layers";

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
    <section aria-labelledby="category-heading" className="border-y border-border py-8 sm:py-10">
      <SectionHeading eyebrow="Categories" title="Browse by category" />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((category, index) => (
          <li key={category.id}>
            <Link
              className={`group flex min-h-24 flex-col items-center justify-center gap-2 rounded-sm border px-3 py-4 text-center transition-colors ${
                index === 3
                  ? "border-brand-copper bg-brand-copper text-white hover:bg-[#9e4e22]"
                  : "border-border bg-white text-foreground hover:border-brand-copper hover:text-brand-copper"
              }`}
              href={`/shop?category=${category.slug}`}
              prefetch={false}
            >
              <Icon
                className="size-6"
                name={CATEGORY_ICONS[category.slug] ?? DEFAULT_ICON}
              />
              <span className="text-xs font-medium sm:text-sm">{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
