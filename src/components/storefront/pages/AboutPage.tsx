import Image from "next/image";
import Link from "next/link";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { Container } from "@/components/ui/Container";
import type { PublicCategory } from "@/services/storefrontApi";

const experienceSteps = [
  {
    number: "01",
    title: "Explore",
    description:
      "Browse fashion, accessories and lifestyle products.",
  },
  {
    number: "02",
    title: "Choose",
    description:
      "Review product details and available options before adding items to your cart.",
  },
  {
    number: "03",
    title: "Follow along",
    description:
      "Review order details and manage order status from your account.",
  },
];

export function AboutPage({ categories }: { categories: PublicCategory[] }) {
  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container wide>
        <StoreBreadcrumb currentPage="About" />

        <section className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-copper">
              About Attraction by Vera
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Discover fashion and lifestyle, all in one place.
            </h1>
            <div className="mt-5 grid gap-4 text-sm leading-7 text-muted sm:text-base">
              <p>
                Attraction by Vera is a customer-facing fashion and lifestyle
                storefront. It brings product discovery, product details, a
                wishlist, checkout and order tracking together in one shopping
                experience.
              </p>
            </div>
            <Link
              className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-foreground px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3b3b3d]"
              href="/shop"
            >
              Explore the shop
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-surface">
            <Image
              alt="Fashion portrait featuring a black hat"
              className="object-cover object-center"
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 60vw"
              src="/assets/attractive-woman-wearing-hat-posing-black-background.png"
            />
          </div>
        </section>

        {categories.length > 0 && (
        <section className="mt-16 sm:mt-20">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-copper">
            What you can explore
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Browse your way
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Explore collections across these store departments.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  className="flex min-h-16 items-center justify-between rounded-lg border border-border bg-white px-5 py-4 font-medium text-foreground transition-colors hover:border-brand-copper hover:text-brand-copper"
                  href={`/categories/${category.slug}`}
                >
                  {category.name}
                  <span aria-hidden="true" className="text-brand-copper">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        )}

        <section
          className="mt-16 rounded-lg bg-surface-subtle px-5 py-8 sm:mt-20 sm:px-8 sm:py-10"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-copper">
            The shopping experience
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Shop with clarity
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            A simple path from product discovery to order updates.
          </p>
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {experienceSteps.map((step) => (
              <li
                className="rounded-lg border border-border bg-white p-5"
                key={step.number}
              >
                <p className="text-sm font-semibold tracking-wide text-brand-copper">
                  {step.number}
                </p>
                <h2 className="mt-3 text-lg font-semibold text-foreground">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Need help?
            </h2>
            <p className="mt-1 text-sm text-muted">
              Find our contact details and get in touch.
            </p>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-foreground px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-surface"
            href="/contact"
          >
            Contact us
          </Link>
        </section>
      </Container>
    </main>
  );
}
