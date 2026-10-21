import { RequireAuth } from "@/components/shared/RequireAuth";
import { CheckoutPage } from "@/components/storefront/checkout/CheckoutPage";

/**
 * Route guard for /checkout.
 * Unauthenticated visitors are redirected to /login?returnUrl=/checkout.
 */
export default function StorefrontCheckoutPage() {
  return (
    <RequireAuth returnUrl="/checkout">
      <CheckoutPage />
    </RequireAuth>
  );
}
