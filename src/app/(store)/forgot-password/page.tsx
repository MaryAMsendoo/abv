import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/components/storefront/auth/ForgotPasswordPage";

// One-time links land here: keep them out of search results and never pass
// this page's address to other sites.
export const metadata: Metadata = {
  title: "Forgot your password",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ForgotPasswordPage />;
}
