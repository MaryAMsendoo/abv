export type IconName =
  | "menu"
  | "close"
  | "search"
  | "heart"
  | "cart"
  | "user"
  | "grid"
  | "package"
  | "layers"
  | "users"
  | "tag"
  | "megaphone"
  | "star"
  | "chart"
  | "settings"
  | "shield"
  | "chevron-down"
  | "arrow-right"
  | "check"
  | "home"
  | "map-pin"
  | "bell"
  | "lock"
  | "log-out"
  | "receipt"
  | "bag"
  | "more";

type IconProps = {
  name: IconName;
  className?: string;
};

export function Icon({ name, className = "size-5" }: IconProps) {
  const sharedProps = {
    "aria-hidden": true as const,
    className,
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.7,
    viewBox: "0 0 24 24",
  };

  switch (name) {
    case "menu":
      return <svg {...sharedProps}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
    case "close":
      return <svg {...sharedProps}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    case "search":
      return <svg {...sharedProps}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>;
    case "heart":
      return <svg {...sharedProps}><path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10a4.6 4.6 0 0 1 8.8-1.7 4.6 4.6 0 0 1 8.8 1.7Z" /></svg>;
    case "cart":
      return <svg {...sharedProps}><path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6" /><circle cx="9.5" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>;
    case "user":
      return <svg {...sharedProps}><circle cx="12" cy="8" r="4" /><path d="M4 21v-1.2a8 8 0 0 1 16 0V21" /></svg>;
    case "grid":
      return <svg {...sharedProps}><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></svg>;
    case "package":
      return <svg {...sharedProps}><path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z" /><path d="m3.8 7.7 8.2 4.5 8.2-4.5M12 12.2V21M8 5.1l8.4 4.6" /></svg>;
    case "layers":
      return <svg {...sharedProps}><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></svg>;
    case "users":
      return <svg {...sharedProps}><path d="M16 21v-1.5a4.5 4.5 0 0 0-4.5-4.5h-5A4.5 4.5 0 0 0 2 19.5V21" /><circle cx="9" cy="7.5" r="4" /><path d="M22 21v-1.5a4.5 4.5 0 0 0-3.5-4.4M16 3.6a4 4 0 0 1 0 7.8" /></svg>;
    case "tag":
      return <svg {...sharedProps}><path d="M20.6 13.2 13.2 20.6a2 2 0 0 1-2.8 0l-7-7a2 2 0 0 1-.6-1.4V5a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6l7.2 6.8a2 2 0 0 1 0 2.8Z" /><circle cx="7.5" cy="7.5" r="1" /></svg>;
    case "megaphone":
      return <svg {...sharedProps}><path d="M4 14V9a2 2 0 0 1 2-2h3l9-4v17l-9-4H6a2 2 0 0 1-2-2ZM9 16l1.5 5H14l-2-6M21 9a4 4 0 0 1 0 5" /></svg>;
    case "star":
      return <svg {...sharedProps}><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" /></svg>;
    case "chart":
      return <svg {...sharedProps}><path d="M3 3v18h18M8 15l4-4 3 3 6-7" /><path d="M16 7h5v5" /></svg>;
    case "settings":
      return <svg {...sharedProps}><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1 1.2 1-1.5 2.6-1.5-.6a8 8 0 0 1-1.8 1l-.3 1.6h-3l-.3-1.6a8 8 0 0 1-1.8-1l-1.5.6-1.5-2.6 1.2-1a7 7 0 0 1 0-2l-1.2-1 1.5-2.6 1.5.6a8 8 0 0 1 1.8-1l.3-1.6h3l.3 1.6a8 8 0 0 1 1.8 1l1.5-.6 1.5 2.6-1.2 1a7 7 0 0 1 0 2Z" /></svg>;
    case "shield":
      return <svg {...sharedProps}><path d="M12 3 20 6v5.5c0 4.7-3.4 8-8 9.5-4.6-1.5-8-4.8-8-9.5V6l8-3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case "chevron-down":
      return <svg {...sharedProps}><path d="m6 9 6 6 6-6" /></svg>;
    case "arrow-right":
      return <svg {...sharedProps}><path d="M4 12h16m-7-7 7 7-7 7" /></svg>;
    case "home":
      return <svg {...sharedProps}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9v11h5v-6h4v6h5V9" /></svg>;
    case "check":
      return <svg {...sharedProps}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
    case "map-pin":
      return <svg {...sharedProps}><path d="M12 21s-7-5.6-7-11.5a7 7 0 0 1 14 0C19 15.4 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
    case "bell":
      return <svg {...sharedProps}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>;
    case "lock":
      return <svg {...sharedProps}><rect height="10" rx="2" width="15" x="4.5" y="10.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>;
    case "log-out":
      return <svg {...sharedProps}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></svg>;
    case "more":
      return <svg {...sharedProps}><circle cx="12" cy="5" fill="currentColor" r="1.3" /><circle cx="12" cy="12" fill="currentColor" r="1.3" /><circle cx="12" cy="19" fill="currentColor" r="1.3" /></svg>;
    case "bag":
      return <svg {...sharedProps}><path d="M5 8h14l-1.2 12H6.2Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>;
    case "receipt":
      return <svg {...sharedProps}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" /><path d="M9 8h6M9 12h6" /></svg>;
  }
}
