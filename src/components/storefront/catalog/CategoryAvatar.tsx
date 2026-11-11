import Image from "next/image";
import { Icon, type IconName } from "@/components/shared/Icon";
import type { PublicCategory } from "@/services/storefrontApi";

// An icon and a soft colour for well-known category names. Tailwind needs
// whole class names, so each colour is written out.
const CATEGORY_STYLES: Array<[RegExp, IconName, string]> = [
  [/bag|purse|clutch|tote/i, "bag", "bg-amber-100 text-amber-800"],
  [/shoe|sneaker|heel|sandal|slipper|boot|foot/i, "shoe", "bg-sky-100 text-sky-800"],
  [/eye|glass|sun|shade|spectacle/i, "glasses", "bg-emerald-100 text-emerald-800"],
  [/jewel|neck|ring|ear|bracelet|watch|gold/i, "gem", "bg-violet-100 text-violet-800"],
  [/beauty|health|skin|hair|wig|perfume|makeup/i, "sparkle", "bg-pink-100 text-pink-800"],
  [/dress|gown|cloth|wear|fashion|skirt|shirt/i, "dress", "bg-rose-100 text-rose-800"],
  [/women|lady|ladies|men|gent/i, "user", "bg-orange-100 text-orange-800"],
];
// Anything else gets a colour picked from its name, so it stays the same.
const OTHER_COLOURS = [
  "bg-teal-100 text-teal-800",
  "bg-indigo-100 text-indigo-800",
  "bg-lime-100 text-lime-800",
  "bg-fuchsia-100 text-fuchsia-800",
];

function styleFor(category: PublicCategory): { icon: IconName; colour: string } {
  const text = `${category.name} ${category.slug}`;
  const match = CATEGORY_STYLES.find(([pattern]) => pattern.test(text));
  if (match) return { icon: match[1], colour: match[2] };
  const hash = [...category.slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return { icon: "layers", colour: OTHER_COLOURS[hash % OTHER_COLOURS.length]! };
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
  const { icon, colour } = styleFor(category);
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:bg-brand-copper group-hover:text-white ${colour} ${className}`}
    >
      <Icon className="size-7 sm:size-8" name={icon} />
    </span>
  );
}
