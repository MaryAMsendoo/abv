import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";

export function PromotionSection() {
  return (
    <section aria-label="Featured collections" className="grid gap-3 sm:grid-cols-2">
      <Link
        className="group relative flex min-h-64 overflow-hidden bg-[#101010] sm:min-h-72"
        href="/products/designer-duffle-bag"
        prefetch={false}
      >
        <Image
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-[1.03]"
          fill
          sizes="(max-width: 639px) 100vw, 50vw"
          src="/assets/gucchi-bag.png"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-black/5" />
        <span className="relative z-10 mt-auto block max-w-sm p-6 text-white sm:p-8">
          <span className="block text-xs font-medium uppercase tracking-[0.15em] text-brand-gold">
            Featured
          </span>
          <span className="mt-2 block text-2xl font-semibold">Designer Duffle Bag</span>
          <span className="mt-1 block text-sm text-white/75">
            Discover a statement piece for every journey.
          </span>
          <span className="mt-5 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-foreground">
            Shop bags
          </span>
        </span>
      </Link>

      <div className="grid gap-3">
        <Link
          className="group relative flex min-h-44 overflow-hidden bg-[#151515] sm:min-h-0"
          href="/shop?category=women"
          prefetch={false}
        >
          <Image
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[center_35%] opacity-75 transition-transform duration-500 group-hover:scale-[1.03]"
            fill
            sizes="(max-width: 639px) 100vw, 50vw"
            src="/assets/attractive-woman-wearing-hat-posing-black-background.png"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
          <span className="relative z-10 flex max-w-[62%] flex-col items-start justify-center p-6 text-white sm:p-7">
            <span className="text-xl font-semibold leading-tight">Women’s collections</span>
            <span className="mt-2 text-xs leading-5 text-white/75">
              Find a look that feels like you.
            </span>
            <span className="mt-4 inline-flex rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white">
              Explore
            </span>
          </span>
        </Link>

        <Link
          className="group relative flex min-h-44 overflow-hidden bg-[#111820] sm:min-h-0"
          href="/products/blue-running-shoe"
          prefetch={false}
        >
          <Image
            alt=""
            className="absolute inset-0 h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.04]"
            fill
            sizes="(max-width: 639px) 100vw, 50vw"
            src="/assets/shoe.png"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-transparent" />
          <span className="relative z-10 flex w-[48%] flex-col items-start justify-center p-5 text-white sm:p-6">
            <span className="text-xl font-semibold leading-tight">Everyday movement</span>
            <span className="mt-2 text-xs leading-5 text-white/75">
              Find your next favourite pair.
            </span>
            <span className="mt-4 inline-flex rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white">
              Shop footwear
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
}
