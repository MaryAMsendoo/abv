import type { Metadata } from "next";
import { ContactPage } from "@/components/storefront/pages/ContactPage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Attraction by Vera using the listed store details.",
};

export default function ContactRoute() {
  return <ContactPage />;
}
