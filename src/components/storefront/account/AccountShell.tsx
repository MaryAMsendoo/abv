"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  { href: "/account/emails", label: "Email preferences", icon: "megaphone" },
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
  // Phones: the account menu opens as a panel from the left.
  const [menuOpen, setMenuOpen] = useState(false);
  const shopping = SHOPPING.filter((item) => wishlistEnabled || item.href !== "/wishlist");
  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.href);

  // Close the panel after moving to another page.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // While it's open: the page behind doesn't scroll, and Escape closes it.
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  }

  const link = (item: NavItem) => {
    const active = isActive(item);
    return (
      <Link
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
          active ? "bg-brand-copper/10 text-brand-copper" : "text-foreground hover:bg-surface"
        }`}
        href={item.href}
        key={item.href}
        onClick={() => setMenuOpen(false)}
      >
        <Icon className="size-[1.15rem] shrink-0" name={item.icon} />
        {item.label}
      </Link>
    );
  };

  const profileCard = (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-white p-4">
      <AccountAvatar />
      <div className="min-w-0">
        <p className="truncate font-semibold text-foreground">{account?.fullName || "My account"}</p>
        <p className="truncate text-xs text-muted">{account?.email}</p>
      </div>
    </div>
  );

  // The grouped menu, the same in the sidebar and the phone panel.
  const menu = (
    <nav aria-label="Account menu" className="grid gap-5">
      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">My shopping</p>
        <div className="mt-2 grid gap-0.5">{shopping.map(link)}</div>
      </div>
      <div>
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Settings</p>
        <div className="mt-2 grid gap-0.5">{SETTINGS.map(link)}</div>
      </div>
      <button
        className="flex min-h-11 items-center gap-3 rounded-md border-t border-border px-3 pt-4 text-sm font-medium text-muted hover:text-danger disabled:opacity-60"
        disabled={signingOut}
        onClick={() => void signOut()}
        type="button"
      >
        <Icon className="size-[1.15rem]" name="log-out" />
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    </nav>
  );

  const current = [...shopping, ...SETTINGS].find(isActive);

  return (
    <main className="flex-1 py-6 sm:py-10" id="main-content">
      <Container>
        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
          {/* Phones and tablets: a menu button under the header opens the panel. */}
          <div className="lg:hidden">
            <button
              aria-controls="account-menu-panel"
              aria-expanded={menuOpen}
              className="flex w-full items-center gap-3 rounded-lg border border-border bg-white p-3 text-left"
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface text-foreground">
                <Icon className="size-5" name="menu" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">My account</span>
                <span className="block truncate text-sm font-semibold text-foreground">{current?.label ?? "Menu"}</span>
              </span>
              <AccountAvatar />
            </button>
          </div>

          {menuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden" id="account-menu-panel">
              <button
                aria-label="Close the account menu"
                className="absolute inset-0 bg-black/40 motion-safe:animate-[abv-fade-in_150ms_ease-out]"
                onClick={() => setMenuOpen(false)}
                type="button"
              />
              <div
                aria-label="Account menu"
                aria-modal="true"
                className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col gap-4 overflow-y-auto bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] shadow-xl motion-safe:animate-[abv-slide-in_200ms_cubic-bezier(0.23,1,0.32,1)]"
                role="dialog"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">My account</p>
                  <button
                    aria-label="Close"
                    className="grid size-10 place-items-center rounded-full hover:bg-surface"
                    onClick={() => setMenuOpen(false)}
                    type="button"
                  >
                    <Icon className="size-5" name="close" />
                  </button>
                </div>
                {profileCard}
                {menu}
              </div>
            </div>
          )}

          {/* Large screens: the sidebar. */}
          <aside aria-label="Your account" className="hidden lg:sticky lg:top-24 lg:grid lg:gap-4">
            {profileCard}
            {menu}
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </Container>
    </main>
  );
}
