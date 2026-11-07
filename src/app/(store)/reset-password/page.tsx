import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/storefront/auth/ResetPasswordPage";

// One-time links land here: keep them out of search results and never pass
// this page's address to other sites.
export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ResetPasswordPage />;
}
