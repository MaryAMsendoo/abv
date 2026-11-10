import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import type { PublicPromotion } from "@/services/promotionsApi";
import { Reveal } from "@/components/storefront/home/Reveal";

/** The full-width banner set by staff in Admin → Promotions. Hidden when none is live. */
export function WideBanner({ promotion }: { promotion: PublicPromotion | null }) {
  if (!promotion) return null;

  return (
    <Reveal>
    <section
      aria-labelledby={`banner-${promotion.id}`}
      className="relative isolate my-4 flex min-h-[16rem] overflow-hidden rounded-sm bg-[#101010] text-white sm:min-h-[19rem]"
    >
      <Image alt="" className="abv-kenburns -z-10 object-cover opacity-70" fill sizes="100vw" src={promotion.imageUrl} unoptimized />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
      <div className="relative z-10 flex max-w-xl flex-col items-start justify-center p-6 sm:p-10">
        {promotion.eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">{promotion.eyebrow}</p>
        )}
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl" id={`banner-${promotion.id}`}>
          {promotion.title}
        </h2>
        {promotion.subtitle && <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">{promotion.subtitle}</p>}
        {promotion.couponCode && (
          <p className="mt-3 text-sm">
            Use code <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono font-semibold">{promotion.couponCode}</span>
          </p>
        )}
        <ButtonLink className="mt-5 min-h-10" href={promotion.linkPath} variant="secondary">
          {promotion.buttonLabel}
        </ButtonLink>
      </div>
    </section>
    </Reveal>
  );
}
