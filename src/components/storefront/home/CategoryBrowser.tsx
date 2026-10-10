import Link from "next/link";
import { Icon, type IconName } from "@/components/shared/Icon";
import { categories } from "@/data/categories";
import { SectionHeading } from "@/components/storefront/home/SectionHeading";

const categoryIcons: Record<string, IconName> = {
  women: "user",
  lifestyle: "layers",
  sports: "package",
  babies: "star",
  "health-beauty": "shield",
  men: "user",
};

export function CategoryBrowser() {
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
              <Icon className="size-6" name={categoryIcons[category.id]} />
              <span className="text-xs font-medium sm:text-sm">{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
