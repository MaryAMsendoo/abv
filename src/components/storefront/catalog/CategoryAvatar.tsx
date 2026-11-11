import Image from "next/image";
import { Icon, type IconName } from "@/components/shared/Icon";
import type { PublicCategory } from "@/services/storefrontApi";

// Icons for well-known category names, used only when there is no photo.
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

/**
 * A category's round picture: the cover photo staff chose, else the newest
 * product's photo (the API picks), else an icon. The homepage asks for icons. Hover styles come from a
 * parent with the `group` class.
 */
export function CategoryAvatar({
  category,
  className = "size-16 sm:size-20",
  photo = true,
}: {
  category: PublicCategory;
  className?: string;
  /** False shows the icon even when there is a photo (the homepage row). */
  photo?: boolean;
}) {
  if (photo && category.imageUrl) {
    return (
      <span
        className={`relative block shrink-0 overflow-hidden rounded-full border border-border bg-surface transition-shadow group-hover:border-brand-copper group-hover:ring-4 group-hover:ring-brand-copper/15 ${className}`}
      >
        <Image
          alt=""
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          fill
          sizes="96px"
          src={category.imageUrl}
          unoptimized
        />
      </span>
    );
  }
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full border border-brand-copper/25 bg-brand-copper/10 text-brand-copper transition-colors group-hover:border-brand-copper group-hover:bg-brand-copper group-hover:text-white ${className}`}
    >
      <Icon className="size-6 sm:size-7" name={iconFor(category)} />
    </span>
  );
}
