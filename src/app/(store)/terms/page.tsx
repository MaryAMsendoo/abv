import type { Metadata } from "next";
import { TermsPage } from "@/components/storefront/pages/LegalPages";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Ordering, paying, delivery, cancelling and refunds at Attractions by Vera.",
};

export default function TermsRoute() {
  return <TermsPage />;
}
