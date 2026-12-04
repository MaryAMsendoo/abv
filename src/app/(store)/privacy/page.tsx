import type { Metadata } from "next";
import { PrivacyPage } from "@/components/storefront/pages/LegalPages";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Attractions by Vera collects, why, and your rights.",
};

export default function PrivacyRoute() {
  return <PrivacyPage />;
}
