import type { Metadata } from "next";
import { VerifyEmailPage } from "@/components/storefront/auth/VerifyEmailPage";

// One-time links land here: keep them out of search results and never pass
// this page's address to other sites.
export const metadata: Metadata = {
  title: "Confirm your email",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <VerifyEmailPage />;
}
