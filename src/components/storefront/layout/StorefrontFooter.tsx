import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { storeContact } from "@/data/store-contact";

const accountLinks = [
  { href: "/account", label: "My Account" },
  { href: "/login", label: "Login / Register" },
  { href: "/cart", label: "Cart" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/shop", label: "Shop" },
];

const supportLinks = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function StorefrontFooter() {
  return (
    <footer className="mt-auto bg-surface-dark text-white">
      <Container wide className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.35fr_1.2fr_0.9fr_0.9fr] lg:gap-12 lg:py-16">
        <div>
          <Link aria-label="Attractions by Vera home" className="inline-flex" href="/">
            <Image
              alt="Attractions by Vera"
              className="h-auto w-48"
              height={94}
              src="/assets/abv-logo.png"
              width={400}
            />
          </Link>
          <h2 className="mt-5 text-lg font-semibold">Subscribe</h2>
          <p className="mt-2 text-sm text-white/80">Get 10% off your first order</p>
          <form action="#" className="mt-4 flex max-w-sm">
            <label className="sr-only" htmlFor="newsletter-email">
              Email address for newsletter
            </label>
            <input
              autoComplete="email"
              className="min-w-0 flex-1 rounded-l-md border border-white/70 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/50 focus:border-brand-gold"
              id="newsletter-email"
              name="email"
              placeholder="Enter your email"
              type="email"
            />
            <button
              aria-label="Subscribe to newsletter"
              className="rounded-r-md border border-l-0 border-white/70 px-4 text-brand-gold hover:bg-white/10"
              type="submit"
            >
              <span aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <div>
          <h2 className="text-lg font-semibold">Support</h2>
          <address className="mt-4 space-y-2 text-sm not-italic leading-6 text-white/80">
            <p>{storeContact.address}</p>
            <a className="block hover:text-brand-gold" href={`mailto:${storeContact.email}`}>
              {storeContact.email}
            </a>
            <a className="block hover:text-brand-gold" href={`tel:${storeContact.phoneLink}`}>
              {storeContact.phone}
            </a>
          </address>
        </div>

        <nav aria-label="Account links">
          <h2 className="text-lg font-semibold">Account</h2>
          <ul className="mt-4 grid gap-2.5 text-sm text-white/80">
            {accountLinks.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-brand-gold" href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Support links">
          <h2 className="text-lg font-semibold">Quick Links</h2>
          <ul className="mt-4 grid gap-2.5 text-sm text-white/80">
            {supportLinks.map((item) => (
              <li key={item.href}>
                <Link className="hover:text-brand-gold" href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li><a className="hover:text-brand-gold" href="/#privacy">Privacy Policy</a></li>
            <li><a className="hover:text-brand-gold" href="/#terms">Terms of Use</a></li>
          </ul>
        </nav>
      </Container>

      <div className="border-t border-white/10">
        <Container wide className="py-4 text-center text-xs text-white/45 sm:text-sm">
          © {new Date().getFullYear()} Attractions by Vera. All rights reserved.
        </Container>
      </div>
    </footer>
  );
}
