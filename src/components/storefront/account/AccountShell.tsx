"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { Container } from "@/components/ui/Container";
import { useAuth } from "@/context/auth-context";
import { usePublicSettings, whatsappHref } from "@/lib/public-settings";
import { WhatsAppMark } from "@/components/storefront/layout/WhatsAppButton";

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

/** Fired by the header's menu button on account pages (phones and tablets). */
export const OPEN_ACCOUNT_MENU = "abv:open-account-menu";

/** Things not in the account menu, behind the ⋮ button. */
const QUICK_ACTIONS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/shop", label: "Search the shop", icon: "search" },
  { href: "/contact", label: "Contact us", icon: "megaphone" },
  { href: "/about", label: "About us", icon: "home" },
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
  const { wishlist_enabled: wishlistEnabled, whatsapp_number: whatsapp } = usePublicSettings();
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  // Phones: the account menu opens as a panel from the left.
  const [menuOpen, setMenuOpen] = useState(false);
  const shopping = SHOPPING.filter((item) => wishlistEnabled || item.href !== "/wishlist");
  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.href);

  // Close the panel and quick actions after moving to another page.
  useEffect(() => {
    setMenuOpen(false);
    setActionsOpen(false);
  }, [pathname]);

  // The header's menu button opens the account menu here.
  useEffect(() => {
    const open = () => setMenuOpen(true);
    window.addEventListener(OPEN_ACCOUNT_MENU, open);
    return () => window.removeEventListener(OPEN_ACCOUNT_MENU, open);
  }, []);

  // Quick actions close on a tap elsewhere or Escape.
  useEffect(() => {
    if (!actionsOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!actionsRef.current?.contains(event.target as Node)) setActionsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActionsOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [actionsOpen]);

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

  return (
    <main className="flex-1 py-6 sm:py-10" id="main-content">
      <Container>
        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
          {/* Phones and tablets: the header's menu button opens the account menu.
              Quick actions float above the WhatsApp button, always in reach
              and taking no room on the page. */}
          <div
            className="fixed bottom-[calc(8.75rem+env(safe-area-inset-bottom,0px))] right-[1.375rem] z-40 lg:hidden"
            ref={actionsRef}
          >
            <button
              aria-controls="account-quick-actions"
              aria-expanded={actionsOpen}
              aria-label="Quick actions"
              className="grid size-10 place-items-center rounded-full border border-border bg-white text-foreground shadow-lg shadow-black/15 transition-colors hover:text-brand-copper"
              onClick={() => setActionsOpen((open) => !open)}
              type="button"
            >
              <Icon className="size-5" name="more" />
            </button>
            {actionsOpen && (
              <div
                className="absolute bottom-full right-0 mb-2 w-56 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-[var(--shadow-popover)]"
                id="account-quick-actions"
                role="menu"
              >
                {QUICK_ACTIONS.map((action) => (
                  <Link
                    className="flex min-h-11 items-center gap-3 px-4 text-sm text-foreground hover:bg-surface hover:text-brand-copper"
                    href={action.href}
                    key={action.href}
                    onClick={() => setActionsOpen(false)}
                    role="menuitem"
                  >
                    <Icon className="size-[1.15rem] shrink-0" name={action.icon} />
                    {action.label}
                  </Link>
                ))}
                {whatsapp && (
                  <a
                    className="flex min-h-11 items-center gap-3 px-4 text-sm text-foreground hover:bg-surface hover:text-brand-copper"
                    href={whatsappHref(whatsapp, "Hello Attractions by Vera, I have a question about my account.")}
                    onClick={() => setActionsOpen(false)}
                    rel="noopener noreferrer"
                    role="menuitem"
                    target="_blank"
                  >
                    <WhatsAppMark className="size-[1.15rem] shrink-0 text-[#25D366]" />
                    Chat on WhatsApp
                  </a>
                )}
              </div>
            )}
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
