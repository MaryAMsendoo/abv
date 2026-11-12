import { Suspense } from "react";
import { UnsubscribePage } from "@/components/storefront/UnsubscribePage";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

export default function Unsubscribe() {
  return (
    <Suspense>
      <UnsubscribePage />
    </Suspense>
  );
}
