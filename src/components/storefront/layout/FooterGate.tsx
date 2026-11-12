"use client";

import { usePathname } from "next/navigation";

/** The footer, except on account pages on phones and tablets (they have their own menu). */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inAccount = pathname === "/account" || pathname.startsWith("/account/");
  return <div className={inAccount ? "hidden lg:contents" : "contents"}>{children}</div>;
}
