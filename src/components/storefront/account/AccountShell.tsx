"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { Container } from "@/components/ui/Container";
import { useAuth } from "@/context/auth-context";
import { usePublicSettings } from "@/lib/public-settings";

type NavItem = { href: string; label: string; icon: IconName; match?: (path: string) => boolean };

const SHOPPING: NavItem[] = [
  { href: "/account", label: "Overview", icon: "home", match: (path) => path === "/account" },
  {
    href: "/account/orders",
    label: "My orders",
    icon: "package",
    match: (path) => path.startsWith("/account/orders"),
  },
  { href: "/account/cancellations", label: "Cancellations", icon: "receipt" },
  { href: "/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/account/alerts", label: "Back-in-stock alerts", icon: "bell" },
];

const SETTINGS: NavItem[] = [
  { href: "/account/profile", label: "Profile", icon: "user" },
  { href: "/account/addresses", label: "Addresses", icon: "map-pin" },
  { href: "/account/security", label: "Password & security", icon: "lock" },
];

export function initialsOf(name: string | undefined, email: string | undefined) {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase();
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (email ?? "?").slice(0, 1).toUpperCase();
}

/** Round initials, the account's picture. */
export function AccountAvatar({ size = "md" }: { size?: "md" | "lg" }) {
  const { account } = useAuth();
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-brand-copper font-semibold text-white ${
        size === "lg" ? "size-20 text-2xl" : "size-11 text-sm"
      }`}
    >
      {initialsOf(account?.fullName, account?.email)}
    </span>
  );
}

/**
 * Every /account page: who's signed in, and the account menu in two groups
 * (shopping, settings). A sidebar on large screens; a scrolling bar of
 * links on phones.
 */
export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { account, logout } = useAuth();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  const [signingOut, setSigningOut] = useState(false);
  const shopping = SHOPPING.filter((item) => wishlistEnabled || item.href !== "/wishlist");
  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.href);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  }

  const link = (item: NavItem, compact: boolean) => {
    const active = isActive(item);
    return (
      <Link
        aria-current={active ? "page" : undefined}
        className={
          compact
            ? `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                active
                  ? "border-brand-copper bg-brand-copper/10 text-brand-copper"
                  : "border-border bg-white text-foreground hover:border-brand-copper"
              }`
            : `flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                active ? "bg-brand-copper/10 text-brand-copper" : "text-foreground hover:bg-surface"
              }`
        }
        href={item.href}
        key={item.href}
      >
        <Icon className="size-[1.15rem] shrink-0" name={item.icon} />
        {item.label}
      </Link>
    );
  };

  return (
    <main className="flex-1 py-6 sm:py-10" id="main-content">
      <Container>
        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
          <aside aria-label="Your account" className="lg:sticky lg:top-24">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-white p-4">
              <AccountAvatar />
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{account?.fullName || "My account"}</p>
                <p className="truncate text-xs text-muted">{account?.email}</p>
              </div>
            </div>

            {/* Phones and tablets: one scrolling row. */}
            <nav aria-label="Account menu" className="-mx-4 mt-3 overflow-x-auto px-4 pb-1 lg:hidden">
              <div className="flex gap-2">{[...shopping, ...SETTINGS].map((item) => link(item, true))}</div>
            </nav>

            {/* Large screens: grouped sidebar. */}
            <nav aria-label="Account menu" className="mt-4 hidden gap-5 lg:grid">
              <div>
                <p className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">My shopping</p>
                <div className="mt-2 grid gap-0.5">{shopping.map((item) => link(item, false))}</div>
              </div>
              <div>
                <p className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Settings</p>
                <div className="mt-2 grid gap-0.5">{SETTINGS.map((item) => link(item, false))}</div>
              </div>
              <button
                className="flex min-h-10 items-center gap-3 rounded-md border-t border-border px-3 pt-4 text-sm font-medium text-muted hover:text-danger disabled:opacity-60"
                disabled={signingOut}
                onClick={() => void signOut()}
                type="button"
              >
                <Icon className="size-[1.15rem]" name="log-out" />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </nav>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </main>
  );
}
