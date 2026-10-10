import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

export function EyewearBanner() {
  return (
    <section
      aria-labelledby="eyewear-heading"
      className="relative isolate my-4 flex min-h-[16rem] overflow-hidden bg-[#101010] text-white sm:min-h-[19rem]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_52%,#393939_0%,#1a1a1a_48%,#101010_82%)]"
      />
      <div className="relative z-10 flex w-[68%] flex-col items-start justify-center p-6 sm:w-[55%] sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-gold">
          Lifestyle
        </p>
        <h2
          className="mt-3 max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"
          id="eyewear-heading"
        >
          The eyewear edit
        </h2>
        <p className="mt-2 max-w-xs text-sm leading-6 text-white/70">
          Find a frame that brings your look together.
        </p>
        <ButtonLink className="mt-5 min-h-10" href="/products/classic-sunglasses" variant="secondary">
          Discover
        </ButtonLink>
      </div>
      <Link
        aria-label="Discover classic sunglasses"
        className="absolute inset-y-0 right-0 flex w-[48%] items-center justify-center"
        href="/products/classic-sunglasses"
        prefetch={false}
      >
        <Image
          alt=""
          className="h-[66%] w-[95%] object-contain drop-shadow-[0_16px_24px_rgb(0_0_0/0.35)] sm:h-[76%]"
          height={440}
          sizes="(max-width: 639px) 48vw, 42vw"
          src="/assets/glass.png"
          width={1143}
        />
      </Link>
    </section>
  );
}
