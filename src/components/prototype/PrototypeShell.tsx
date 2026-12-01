"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/shared/Icon";
import { PEOPLE } from "./data";
import { PrototypeStoreProvider, usePrototypeStore } from "./store";

type NavEntry = { href: string; label: string; icon: IconName; isNew?: boolean; show?: "managePos" | "seeCost" };

const NAV: NavEntry[] = [
  { href: "/prototype", label: "About this prototype", icon: "grid" },
  { href: "/prototype/till", label: "Till: open & close", icon: "lock", isNew: true },
  { href: "/prototype/sell", label: "New store sale", icon: "bag", isNew: true },
  { href: "/prototype/sales", label: "Sales records", icon: "receipt", isNew: true },
  { href: "/prototype/stock", label: "Stock", icon: "package" },
  { href: "/prototype/reports/categories", label: "Category reports", icon: "chart", isNew: true },
  { href: "/prototype/finance", label: "Finance", icon: "chart" },
  { href: "/prototype/products/cost-price", label: "Product cost price", icon: "tag", isNew: true, show: "seeCost" },
  { href: "/prototype/settings/pos", label: "Settings · POS terminals", icon: "settings", isNew: true, show: "managePos" },
];

function active(pathname: string, href: string) {
  return href === "/prototype" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { can } = usePrototypeStore();
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <span className="inline-flex rounded-sm bg-white px-3 py-2">
          <Image alt="Attractions by Vera" className="h-auto w-44" height={94} src="/assets/abv-logo.png" width={400} />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-brand-gold">Prototype · sample data</p>
      </div>
      <nav aria-label="Prototype navigation" className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="grid gap-1">
          {NAV.filter((entry) => !entry.show || can[entry.show]).map((entry) => {
            const current = active(pathname, entry.href);
            return (
              <li key={entry.href}>
                <Link
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                    current ? "bg-white/12 text-white shadow-[inset_3px_0_0_var(--brand-gold)]" : "text-white/70 hover:bg-white/8 hover:text-white"
                  }`}
                  href={entry.href}
                  onClick={onNavigate}
                >
                  <Icon className="size-4.5 shrink-0" name={entry.icon} />
                  <span className="flex-1">{entry.label}</span>
                  {entry.isNew && <span className="rounded-full bg-brand-gold/20 px-2 py-0.5 text-[0.6875rem] font-semibold text-brand-gold">New</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { me, setMe, myShift } = usePrototypeStore();
  const [open, setOpen] = useState(false);
  const title = [...NAV].sort((a, b) => b.href.length - a.href.length).find((entry) => active(pathname, entry.href))?.label;

  return (
    <div className="admin-app min-h-screen bg-surface-subtle lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-[#171719] text-white lg:block">
        <Sidebar pathname={pathname} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/55" onClick={() => setOpen(false)} type="button" />
          <aside className="relative h-full w-[min(19rem,85vw)] bg-[#171719] text-white">
            <Sidebar onNavigate={() => setOpen(false)} pathname={pathname} />
          </aside>
        </div>
      )}
      <div className="flex min-h-screen min-w-0 flex-col lg:col-start-2">
        <div className="bg-brand-copper px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
          Prototype for review — sample data only. Changes last until you refresh the page.
        </div>
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-white px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button aria-label="Open menu" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-border lg:hidden" onClick={() => setOpen(true)} type="button">
              <Icon name="menu" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-muted">Attractions by Vera</p>
              <p className="truncate text-sm font-semibold text-foreground">{title ?? "Prototype"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              className={`hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${myShift ? "bg-green-50 text-green-800" : "bg-surface text-muted"}`}
              href="/prototype/till"
            >
              <span className={`size-2 rounded-full ${myShift ? "bg-green-500" : "bg-muted/50"}`} />
              {myShift ? "Till open" : "Till closed"}
            </Link>
            <label className="flex items-center gap-2 rounded-md border border-dashed border-brand-copper/50 px-2 py-1 text-xs">
              <span className="text-muted">Prototype · signed in as</span>
              <select className="bg-transparent font-semibold text-foreground" onChange={(event) => setMe(event.target.value)} value={me.id}>
                {PEOPLE.map((person) => (
                  <option key={person.id} value={person.id}>{person.name} ({person.roleLabel})</option>
                ))}
              </select>
            </label>
          </div>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

/** The admin frame (dark menu, white header) without needing a staff sign-in. */
export function PrototypeShell({ children }: { children: ReactNode }) {
  return (
    <PrototypeStoreProvider>
      <Frame>{children}</Frame>
    </PrototypeStoreProvider>
  );
}
