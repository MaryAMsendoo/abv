import type { Metadata } from "next";
import { ContactPage } from "@/components/storefront/pages/ContactPage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Call, WhatsApp or email Attractions by Vera."
};

export default function ContactRoute() {
  return <ContactPage />;
}
