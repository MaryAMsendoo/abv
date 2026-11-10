import Image from "next/image";
import Link from "next/link";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { Container } from "@/components/ui/Container";
import type { PublicCategory } from "@/services/storefrontApi";

const experienceSteps = [
  {
    number: "1",
    title: "Pick what you love",
    description: "Choose your size or colour and add it to your cart.",
  },
  {
    number: "2",
    title: "Pay safely",
    description: "Pay by card or bank transfer. We only prepare your order once payment is in.",
  },
  {
    number: "3",
    title: "We deliver",
    description: "We send it to your door anywhere in Nigeria. Follow your order from your account.",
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
              About us
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Fashion and accessories from Makurdi, delivered across Nigeria.
            </h1>
            <div className="mt-5 grid gap-4 text-sm leading-7 text-muted sm:text-base">
              <p>
                Attractions by Vera is a fashion and accessories store in Makurdi, Benue State. We sell bags,
                shoes, eyewear and more, and deliver to every state in Nigeria.
              </p>
              <p>
                Shop online any time, pay safely by card or bank transfer, and follow your order until it
                reaches you.
              </p>
            </div>
            <Link
              className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-foreground px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3b3b3d]"
              href="/shop"
            >
              Shop now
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
            Categories
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            What we sell
          </h2>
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
            How it works
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Ordering is easy
          </h2>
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
              Call, WhatsApp or email us.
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
