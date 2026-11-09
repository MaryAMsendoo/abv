import Link from "next/link";

const accountLinks = [
  { href: "/account", label: "Overview" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Address book" },
  { href: "/account/orders", label: "Order history" },
  { href: "/account/cancellations", label: "Cancellations" },
  { href: "/account/security", label: "Security" },
];

type AccountNavigationProps = {
  currentPath: string;
};

export function AccountNavigation({ currentPath }: AccountNavigationProps) {
  return (
    <nav aria-label="Customer account" className="mb-6">
      <ul className="flex flex-wrap gap-2 border-b border-border">
        {accountLinks.map((link) => {
          const isActive = currentPath === link.href;

          return (
            <li key={link.href}>
              <Link
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-brand-copper text-brand-copper"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
                href={link.href}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
