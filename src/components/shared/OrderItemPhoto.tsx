/* eslint-disable @next/next/no-img-element -- small product photos from the shop's own storage */

type PhotoItem = { id: string; imageUrl?: string | null; productNameSnapshot: string; quantity: number };

const SIZES = { sm: "size-9", md: "size-12" } as const;

/** One order item's photo in a small circle; the name's first letter if it has none. */
export function OrderItemPhoto({ item, size = "md" }: { item: PhotoItem; size?: keyof typeof SIZES }) {
  return (
    <span
      className={`relative grid ${SIZES[size]} shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface text-sm font-semibold text-muted`}
    >
      {item.imageUrl ? (
        <img alt="" className="size-full object-cover" loading="lazy" src={item.imageUrl} />
      ) : (
        <span aria-hidden="true">{item.productNameSnapshot.trim().charAt(0).toUpperCase() || "?"}</span>
      )}
    </span>
  );
}

/** Every item of an order as overlapping circles, to see the order at a glance. */
export function OrderItemPhotos({ items, max = 5 }: { items: PhotoItem[]; max?: number }) {
  if (items.length === 0) return null;
  const shown = items.slice(0, max);
  const more = items.length - shown.length;
  return (
    <span
      aria-label={items.map((item) => `${item.productNameSnapshot} × ${item.quantity}`).join(", ")}
      className="flex items-center"
      role="img"
    >
      {shown.map((item, index) => (
        <span className={index > 0 ? "-ml-2.5" : ""} key={item.id} title={item.productNameSnapshot}>
          <span className="block rounded-full ring-2 ring-white">
            <OrderItemPhoto item={item} size="sm" />
          </span>
        </span>
      ))}
      {more > 0 && (
        <span className="-ml-2.5 grid size-9 place-items-center rounded-full bg-foreground text-xs font-semibold text-white ring-2 ring-white">
          +{more}
        </span>
      )}
    </span>
  );
}
