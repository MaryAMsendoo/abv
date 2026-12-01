import type { Metadata } from "next";
import { PrototypeShell } from "@/components/prototype/PrototypeShell";

export const metadata: Metadata = {
  title: "Prototype",
  robots: { index: false, follow: false },
};

export default function PrototypeLayout({ children }: { children: React.ReactNode }) {
  return <PrototypeShell>{children}</PrototypeShell>;
}
