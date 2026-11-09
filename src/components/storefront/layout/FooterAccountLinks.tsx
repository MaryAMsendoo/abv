"use client";

import Link from "next/link";
import { usePublicSettings } from "@/lib/public-settings";

const accountLinks = [
  { href: "/account", label: "My Account" },
  { href: "/login", label: "Login / Register" },
  { href: "/cart", label: "Cart" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/shop", label: "Shop" },
];

/** The footer's account links; Wishlist is left out while it's switched off. */
export function FooterAccountLinks() {
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  return (
    <ul className="mt-4 grid gap-2.5 text-sm text-white/80">
      {accountLinks
        .filter((item) => wishlistEnabled || item.href !== "/wishlist")
        .map((item) => (
          <li key={item.href}>
            <Link className="hover:text-brand-gold" href={item.href} prefetch={false}>
              {item.label}
            </Link>
          </li>
        ))}
    </ul>
  );
}
