import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { ButtonLink } from "@/components/ui/Button";

/** `categories` are the store's real, visible categories (from the page). */
export function HeroSection({ categories }: { categories: { id: string; name: string; slug: string }[] }) {
  return (
    <section
      aria-label="Featured collections"
      className="grid gap-4 py-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-5 lg:py-7"
    >
      <nav
        aria-label="Shop by category"
        className="hidden border-r border-border pr-4 lg:block"
      >
        <ul className="grid">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                className="flex min-h-9 items-center justify-between gap-2 px-2 text-sm text-foreground transition-colors hover:text-brand-copper"
                href={`/shop?category=${category.slug}`}
                prefetch={false}
              >
                {category.name}
                <Icon className="size-4 -rotate-90 text-muted" name="chevron-down" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="relative isolate flex min-h-[19rem] overflow-hidden bg-[#101010] sm:min-h-[24rem] lg:min-h-[26rem]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_50%,#333333_0%,#161616_43%,#101010_75%)]"
        />
        <div className="relative z-10 flex w-full flex-col items-start justify-center px-6 py-10 text-white sm:px-10 lg:w-[53%] lg:px-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Attractions by Vera
          </p>
          <h1 className="mt-4 max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]">
            Pieces chosen
            <br />
            with care
          </h1>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/75">
            Bags, shoes, eyewear and more, delivered across Nigeria.
          </p>
          <ButtonLink
            className="mt-6 min-h-10 px-5"
            href="/shop"
            variant="secondary"
          >
            Shop now
          </ButtonLink>
        </div>
        <Link
          aria-label="Discover the designer duffle bag"
          className="absolute inset-y-0 right-0 hidden w-[54%] items-center justify-center overflow-hidden sm:flex"
          href="/shop"
          prefetch={false}
        >
          <Image
            alt=""
            className="h-[78%] w-[84%] object-contain drop-shadow-[0_24px_32px_rgb(0_0_0/0.4)]"
            height={440}
            priority
            sizes="(max-width: 1023px) 50vw, 40vw"
            src="/assets/gucchi-bag.png"
            width={600}
          />
        </Link>
        <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
          {[0, 1, 2, 3, 4].map((dot) => (
            <span
              aria-label={dot === 2 ? "Featured slide" : undefined}
              className={`size-1.5 rounded-full ${
                dot === 2 ? "bg-brand-copper" : "bg-white/55"
              }`}
              key={dot}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
