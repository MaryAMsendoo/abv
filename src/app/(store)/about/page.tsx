import type { Metadata } from "next";
import { AboutPage } from "@/components/storefront/pages/AboutPage";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about the Attraction by Vera storefront experience.",
};

export default function AboutRoute() {
  return <AboutPage />;
}
