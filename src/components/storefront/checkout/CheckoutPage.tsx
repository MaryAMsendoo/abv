"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";
import { products } from "@/data/products";
import { formatNaira } from "@/lib/currency";
import {
  calculateSubtotal,
  SAMPLE_DELIVERY_FEE,
} from "@/lib/order-pricing";
import type { CheckoutDetails } from "@/types/order";

export function CheckoutPage() {
  const router = useRouter();
  const { cartItems, createOrder, isHydrated } = useStorefrontState();
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutDetails["paymentMethod"]>("cash-on-delivery");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const subtotal = calculateSubtotal(cartItems);
  const total = subtotal + SAMPLE_DELIVERY_FEE;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (cartItems.length === 0) {
      setErrorMessage("Your cart is empty. Add a product before checkout.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const details: CheckoutDetails = {
      fullName: String(formData.get("fullName") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      streetAddress: String(formData.get("streetAddress") ?? "").trim(),
      apartment: String(formData.get("apartment") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      paymentMethod,
    };

    setIsSubmitting(true);

    try {
      const order = createOrder(details);
      router.push(`/order-confirmation/${order.id}`);
    } catch (error) {
      console.error("Unable to create the prototype order.", error);
      setErrorMessage(
        "We could not create this demo order. Your cart has not been cleared; please try again.",
      );
      setIsSubmitting(false);
    }
  }

  if (!isHydrated) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <p aria-busy="true" className="text-sm text-muted">
            Loading your checkout…
          </p>
        </Container>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="Your selection" title="Checkout" />
          <div className="mt-8">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Explore products
                </ButtonLink>
              }
              description="Your cart is empty. Add products before starting checkout."
              title="Nothing to check out yet"
            />
          </div>
        </Container>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-surface-subtle py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Enter your delivery details and review your sample order."
          eyebrow="Your selection"
          title="Checkout"
        />
        <p className="mt-4 text-xs leading-5 text-muted">
          Demo only: checkout creates a local sample order. No payment is taken and no delivery is arranged.
        </p>

        <form
          className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)] lg:gap-8"
          onSubmit={handleSubmit}
        >
          <section
            aria-labelledby="delivery-details-heading"
            className="rounded-lg border border-border bg-white p-5 sm:p-7"
          >
            <h2
              className="text-xl font-semibold text-foreground"
              id="delivery-details-heading"
            >
              Delivery details
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                autoComplete="name"
                id="checkout-full-name"
                label="Full name"
                name="fullName"
                required
              />
              <Input
                autoComplete="email"
                id="checkout-email"
                label="Email address"
                name="email"
                required
                type="email"
              />
              <Input
                autoComplete="tel"
                id="checkout-phone"
                label="Phone number"
                name="phone"
                required
                type="tel"
              />
              <div className="sm:col-span-2">
                <Input
                  autoComplete="street-address"
                  id="checkout-address"
                  label="Street address"
                  name="streetAddress"
                  required
                />
              </div>
              <Input
                autoComplete="address-line2"
                id="checkout-apartment"
                label="Apartment, floor, etc. (optional)"
                name="apartment"
              />
              <Input
                autoComplete="address-level2"
                id="checkout-city"
                label="Town / city"
                name="city"
                required
              />
            </div>

            <fieldset className="mt-7">
              <legend className="text-base font-semibold text-foreground">
                Payment method
              </legend>
              <p className="mt-1 text-sm text-muted">
                This selection is for demonstration only; no payment is processed.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["cash-on-delivery", "Cash on delivery (demo)"],
                    ["card", "Card payment (demo)"],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm font-medium transition-colors ${
                      paymentMethod === value
                        ? "border-brand-copper bg-brand-copper/5"
                        : "border-border hover:border-brand-copper"
                    }`}
                    key={value}
                  >
                    <input
                      checked={paymentMethod === value}
                      className="size-4 accent-[var(--brand-copper)]"
                      name="paymentMethod"
                      onChange={() => setPaymentMethod(value)}
                      type="radio"
                      value={value}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <aside
            aria-labelledby="checkout-summary-heading"
            className="rounded-lg border border-border bg-white p-5 sm:p-7"
          >
            <h2
              className="text-xl font-semibold text-foreground"
              id="checkout-summary-heading"
            >
              Order summary
            </h2>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {cartItems.map((item) => {
                const product = products.find(
                  (entry) => entry.id === item.productId,
                );

                if (!product) {
                  return null;
                }

                return (
                  <li
                    className="flex items-center gap-3 py-4"
                    key={item.key}
                  >
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-surface">
                      <Image
                        alt={product.imageAlt}
                        className="object-contain p-1"
                        fill
                        sizes="64px"
                        src={product.image}
                      />
                      <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {product.name}
                      </p>
                      {Object.entries(item.variants).length > 0 && (
                        <p className="mt-0.5 text-xs text-muted">
                          {Object.entries(item.variants)
                            .map(([name, value]) => `${name}: ${value}`)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium text-foreground">
                      {formatNaira(product.price * item.quantity)}
                    </p>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-foreground">
                  {formatNaira(subtotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Sample delivery fee</dt>
                <dd className="font-medium text-foreground">
                  {formatNaira(SAMPLE_DELIVERY_FEE)}
                </dd>
              </div>
              <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                <dt className="font-semibold text-foreground">Total</dt>
                <dd className="font-semibold text-foreground">
                  {formatNaira(total)}
                </dd>
              </div>
            </dl>
            {errorMessage && (
              <p className="mt-4 text-sm text-danger" role="alert">
                {errorMessage}
              </p>
            )}
            <Button
              className="mt-6 w-full"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Creating demo order…" : "Place demo order"}
            </Button>
            <p className="mt-3 text-center text-xs leading-5 text-muted">
              This does not submit a real order or payment.
            </p>
          </aside>
        </form>
      </Container>
    </main>
  );
}
