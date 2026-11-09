import Image from "next/image";
import Link from "next/link";
import type { PublicPromotion } from "@/services/promotionsApi";

/**
 * Up to three promotion tiles set by staff in Admin → Promotions. The first
 * is the large one. Nothing shows when no tile promotion is live.
 */
export function PromotionSection({ tiles }: { tiles: PublicPromotion[] }) {
  const [lead, ...rest] = tiles;
  if (!lead) return null;

  return (
    <section aria-label="Promotions" className={`grid gap-3 py-4 ${rest.length > 0 ? "sm:grid-cols-2" : ""}`}>
      <PromotionTile large promotion={lead} />
      {rest.length > 0 && (
        <div className="grid gap-3">
          {rest.map((promotion) => (
            <PromotionTile key={promotion.id} promotion={promotion} />
          ))}
        </div>
      )}
    </section>
  );
}

function PromotionTile({ promotion, large = false }: { promotion: PublicPromotion; large?: boolean }) {
  return (
    <Link
      className={`group relative flex overflow-hidden rounded-sm bg-[#101010] ${large ? "min-h-64 sm:min-h-80" : "min-h-44"}`}
      href={promotion.linkPath}
      prefetch={false}
    >
      <Image
        alt=""
        className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
        fill
        sizes="(max-width: 639px) 100vw, 50vw"
        src={promotion.imageUrl}
        unoptimized
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <span className="relative z-10 mt-auto block max-w-md p-6 text-white sm:p-7">
        {promotion.eyebrow && (
          <span className="block text-xs font-medium uppercase tracking-[0.15em] text-brand-gold">{promotion.eyebrow}</span>
        )}
        <span className={`mt-1 block font-semibold leading-tight ${large ? "text-2xl" : "text-xl"}`}>{promotion.title}</span>
        {promotion.subtitle && <span className="mt-1 block text-sm text-white/80">{promotion.subtitle}</span>}
        {promotion.couponCode && (
          <span className="mt-2 block text-sm">
            Use code <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{promotion.couponCode}</span>
          </span>
        )}
        <span className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground">
          {promotion.buttonLabel}
        </span>
      </span>
    </Link>
  );
}
