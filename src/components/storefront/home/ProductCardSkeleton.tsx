/** A grey stand-in for a product card while products load. */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <div className="aspect-[4/4.25] rounded-md bg-surface" />
      <div className="mt-3 h-3 w-4/5 rounded bg-surface" />
      <div className="mt-2 h-2.5 w-3/5 rounded bg-surface" />
      <div className="mt-2.5 h-3.5 w-2/5 rounded bg-surface" />
    </div>
  );
}

/** A grid of stand-in cards, for a page that is still loading products. */
export function ProductGridSkeleton({ count = 8, className }: { count?: number; className: string }) {
  return (
    <ul aria-hidden="true" className={className}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton />
        </li>
      ))}
    </ul>
  );
}
