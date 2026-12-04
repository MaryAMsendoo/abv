"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import { previewCoupon } from "@/services/couponsApi";
import { CouponField, type AppliedCoupon } from "@/components/storefront/checkout/CouponField";
import { CheckoutBankTransfer } from "@/components/storefront/checkout/CheckoutBankTransfer";
import { ApiError } from "@/lib/api";
import { usePublicSettings } from "@/lib/public-settings";
import {
  createCheckoutOrder,
  fetchCustomerAddresses,
  fetchCustomerCart,
  fetchDeliveryQuote,
  initializePaystackPayment,
  type BackendAddress,
  type BackendCart,
} from "@/services/storefrontApi";

const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Ogun",
  "Delta",
  "Edo",
  "Enugu",
  "Kano",
  "Kaduna",
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Ebonyi",
  "Ekiti",
  "Gombe",
  "Imo",
  "Jigawa",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Nasarawa",
  "Niger",
  "Ondo",
  "Osun",
  "Plateau",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

export function CheckoutPage() {
  const router = useRouter();
  const { account } = useAuth();
  const accountId = account?.id;
  const { clearCart, isHydrated } = useStorefrontState();

  // Online payment or direct bank transfer; no cash on delivery.
  const settings = usePublicSettings();
  const [chosenMethod, setChosenMethod] = useState<"paystack" | "bank_transfer">("paystack");
  // Only the methods switched on in Settings; with one, it's chosen for the shopper.
  const paymentMethod = !settings.paystack_enabled && settings.bank_transfer_enabled
    ? "bank_transfer"
    : settings.bank_transfer_enabled
      ? chosenMethod
      : "paystack";
  const paymentWindowMinutes = settings.payment_window_minutes;
  const [selectedState, setSelectedState] = useState("");
  const [city, setCity] = useState("");
  // Saved addresses: the default one fills the form; "new" leaves it for typing.
  const [addresses, setAddresses] = useState<BackendAddress[]>([]);
  const [addressChoice, setAddressChoice] = useState("new");
  const chosenAddress = addresses.find((address) => address.id === addressChoice) ?? null;
  const [deliveryFeeKobo, setDeliveryFeeKobo] = useState(0);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quotedAddress, setQuotedAddress] = useState("");
  const [deliveryQuoteError, setDeliveryQuoteError] = useState("");

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    fetchCustomerAddresses()
      .then((saved) => {
        if (!active || saved.length === 0) return;
        setAddresses(saved);
        const preferred = saved.find((address) => address.isDefault) ?? (saved.length === 1 ? saved[0] : undefined);
        if (preferred) applyAddress(preferred);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [accountId]);

  /** Fills state and town (the other fields take the address as their starting values). */
  function applyAddress(address: BackendAddress | null) {
    setAddressChoice(address?.id ?? "new");
    // A new address starts with empty state and town too.
    setSelectedState(address?.state ?? "");
    setCity(address?.city ?? "");
  }

  const [checkoutCart, setCheckoutCart] = useState<BackendCart | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState(true);
  const [cartError, setCartError] = useState("");
  const [cartReloadKey, setCartReloadKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  // Bank transfer: the receipt is sent with the order.
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptNote, setReceiptNote] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponNotice, setCouponNotice] = useState("");
  // Lines that can no longer be ordered are left out (the server does the
  // same); too few in stock has to be fixed in the cart first.
  const orderLines = (checkoutCart?.items ?? []).filter((item) => !item.unavailable);
  const unavailableLines = (checkoutCart?.items ?? []).filter((item) => item.unavailable);
  const stockProblems = orderLines.filter((item) => item.quantity > Number(item.availableQuantity));
  const subtotalKobo = Number(checkoutCart?.subtotalKobo ?? 0);
  const discountKobo = coupon?.discountKobo ?? 0;
  // The same free-delivery rule as the server (Settings → "Free delivery from").
  const freeDelivery =
    settings.free_delivery_from_naira > 0 && subtotalKobo >= settings.free_delivery_from_naira * 100;
  const chargedDeliveryKobo = freeDelivery ? 0 : deliveryFeeKobo;
  const totalKobo = subtotalKobo + chargedDeliveryKobo - discountKobo;
  const deliveryFee = chargedDeliveryKobo / 100;
  const subtotal = subtotalKobo / 100;
  const total = totalKobo / 100;

  // When the cart changes (reloaded after a price change), work the coupon
  // out again against the new cart, or take it off if it no longer applies.
  const appliedCode = coupon?.code;
  const cartSubtotal = checkoutCart?.subtotalKobo;
  useEffect(() => {
    if (!appliedCode || cartSubtotal === undefined) return;
    let active = true;
    previewCoupon(appliedCode)
      .then((fresh) => {
        if (active) setCoupon(fresh);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCoupon(null);
        setCouponNotice(error instanceof Error ? `Coupon removed: ${error.message}` : "Coupon removed.");
      });
    return () => {
      active = false;
    };
  }, [appliedCode, cartSubtotal]);

  useEffect(() => {
    let active = true;

    async function loadCart() {
      if (!isHydrated) return;
      if (!account) {
        setCheckoutCart(null);
        setIsLoadingCart(false);
        return;
      }

      setIsLoadingCart(true);
      setCartError("");
      try {
        // The saved cart is the one that's ordered (guest items moved into
        // it when the customer signed in).
        const cart = await fetchCustomerCart();
        if (active) setCheckoutCart(cart);
      } catch (error) {
        if (active) {
          setCartError(
            error instanceof Error
              ? error.message
              : "Your cart didn't load. Please try again.",
          );
        }
      } finally {
        if (active) setIsLoadingCart(false);
      }
    }

    void loadCart();
    return () => {
      active = false;
    };
  }, [account, cartReloadKey, isHydrated]);

  useEffect(() => {
    let active = true;
    async function updateQuote() {
      if (!selectedState) {
        setDeliveryFeeKobo(0);
        setQuotedAddress("");
        setDeliveryQuoteError("");
        setIsQuoting(false);
        return;
      }
      setIsQuoting(true);
      setQuotedAddress("");
      setDeliveryQuoteError("");
      try {
        const quote = await fetchDeliveryQuote(selectedState, city);
        if (active) {
          setDeliveryFeeKobo(quote.feeKobo);
          setQuotedAddress(`${selectedState}\n${city.trim()}`);
        }
      } catch (error) {
        if (active) {
          setDeliveryFeeKobo(0);
          setQuotedAddress("");
          setDeliveryQuoteError(
            error instanceof Error
              ? error.message
              : "We don't deliver to this state yet. Please contact us.",
          );
        }
      } finally {
        if (active) setIsQuoting(false);
      }
    }

    void updateQuote();

    return () => {
      active = false;
    };
  }, [selectedState, city]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!account || !checkoutCart) {
      setErrorMessage("Please sign in to check out.");
      return;
    }

    if (orderLines.length === 0) {
      setErrorMessage("Your cart is empty. Add a product before checkout.");
      return;
    }

    if (stockProblems.length > 0) {
      setErrorMessage("Some items don't have enough stock. Go back to your cart to fix them.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const streetAddress = String(formData.get("streetAddress") ?? "").trim();
    const apartment = String(formData.get("apartment") ?? "").trim();
    const cityName = String(formData.get("city") ?? "").trim();

    if (!fullName || !email || !phone || !streetAddress || !cityName) {
      setErrorMessage("Please fill in all required delivery details.");
      return;
    }

    if (
      isQuoting ||
      deliveryQuoteError ||
      quotedAddress !== `${selectedState}\n${cityName}`
    ) {
      setErrorMessage("Please wait a moment while we work out the delivery fee.");
      return;
    }

    if (paymentMethod === "bank_transfer" && !receipt) {
      setErrorMessage("Upload the receipt of your transfer to place the order.");
      return;
    }

    setIsSubmitting(true);

    try {
      const request = {
        recipientName: fullName,
        recipientEmail: email,
        recipientPhone: phone,
        street: streetAddress,
        apartment: apartment || undefined,
        city: cityName,
        state: selectedState,
        paymentMethod,
        expectedTotalKobo: totalKobo,
        ...(coupon ? { couponCode: coupon.code } : {}),
      };
      const fingerprint = JSON.stringify(request);
      if (idempotencyRef.current?.fingerprint !== fingerprint) {
        idempotencyRef.current = {
          fingerprint,
          key: crypto.randomUUID(),
        };
      }
      const idempotencyKey = idempotencyRef.current.key;
      const order = await createCheckoutOrder(
        { ...request, idempotencyKey },
        paymentMethod === "bank_transfer" && receipt ? { file: receipt, note: receiptNote } : undefined,
      );

      if (paymentMethod === "bank_transfer") {
        // Placed with its receipt: the order page shows it's being confirmed.
        clearCart();
        router.push(`/order-confirmation/${order.id}`);
        return;
      }

      // Paying online: it only becomes an order once Paystack confirms the
      // payment, so the cart stays until then (it's emptied on success).
      const callbackUrl = `${window.location.origin}/checkout/verify?orderId=${encodeURIComponent(order.id)}`;
      try {
        const paystackInit = await initializePaystackPayment(order.id, callbackUrl);
        window.location.assign(paystackInit.authorizationUrl);
        return;
      } catch {
        setErrorMessage("We couldn't open Paystack. Nothing was charged. Please try again.");
        setIsSubmitting(false);
        return;
      }
    } catch (error) {
      console.error("Checkout submission failed", error);
      if (error instanceof ApiError && error.code === "CHECKOUT_TOTAL_CHANGED") {
        setCartReloadKey((key) => key + 1);
      }
      // The code stopped working between applying it and paying (expired,
      // used up): take it off so the customer sees the real total.
      if (error instanceof ApiError && error.code?.startsWith("COUPON_")) {
        setCoupon(null);
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Your order didn't go through. Please try again.",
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

  if (!account) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="Checkout" title="Checkout" />
          <div className="mt-8 rounded-lg border border-border bg-white p-6 text-sm">
            <p className="font-semibold text-foreground">
              Sign in to check out.
            </p>
            <p className="mt-2 text-muted">
              Your cart is saved to your account, so you can pick up where you left off.
            </p>
            <ButtonLink className="mt-5" href="/login?returnUrl=/checkout" variant="primary">
              Sign in to continue
            </ButtonLink>
          </div>
        </Container>
      </main>
    );
  }

  if (isLoadingCart) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="Checkout" title="Checkout" />
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your cart…
          </p>
        </Container>
      </main>
    );
  }

  if (cartError) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="Checkout" title="Checkout" />
          <div className="mt-8 rounded-lg border border-danger/30 bg-danger/5 p-5 text-sm" role="alert">
            <p className="font-semibold text-danger">Unable to load your cart</p>
            <p className="mt-2 text-foreground/80">{cartError}</p>
            <Button
              className="mt-4"
              onClick={() => setCartReloadKey((key) => key + 1)}
              variant="secondary"
            >
              Try again
            </Button>
          </div>
        </Container>
      </main>
    );
  }

  if (!checkoutCart || orderLines.length === 0) {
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
              description="Your cart is empty. Add something you love first."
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
          description="Where should we deliver, and how would you like to pay?"
          eyebrow="Checkout"
          title="Checkout"
        />

        <form
          className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.85fr)] lg:gap-8"
          onSubmit={handleSubmit}
        >
          <div className="grid gap-6">
            {/* Delivery Details */}
            <section
              aria-labelledby="delivery-details-heading"
              className="rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm"
            >
              <h2
                className="text-xl font-semibold text-foreground"
                id="delivery-details-heading"
              >
                1. Delivery details
              </h2>
              {addresses.length > 0 && (
                <div className="mt-5">
                  <Select
                    id="checkout-saved-address"
                    label="Deliver to"
                    onChange={(event) => applyAddress(addresses.find((address) => address.id === event.target.value) ?? null)}
                    value={addressChoice}
                  >
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.recipientName} · {address.street}, {address.city}
                        {address.isDefault ? " (default)" : ""}
                      </option>
                    ))}
                    <option value="new">A new address</option>
                  </Select>
                </div>
              )}
              {/* Re-created when another saved address is picked, so its details fill the boxes. */}
              <div className="mt-5 grid gap-4 sm:grid-cols-2" key={addressChoice}>
                <Input
                  autoComplete="name"
                  defaultValue={chosenAddress?.recipientName ?? account?.fullName ?? ""}
                  id="checkout-full-name"
                  label="Full name"
                  name="fullName"
                  required
                />
                <Input
                  autoComplete="email"
                  defaultValue={account?.email ?? ""}
                  id="checkout-email"
                  label="Email address"
                  name="email"
                  required
                  type="email"
                />
                <Input
                  autoComplete="tel"
                  defaultValue={chosenAddress?.recipientPhone ?? account?.phone ?? ""}
                  id="checkout-phone"
                  label="Phone number"
                  name="phone"
                  required
                  type="tel"
                />
                <Select
                  id="checkout-state"
                  label="State / Region"
                  name="state"
                  onChange={(e) => setSelectedState(e.target.value)}
                  required
                  value={selectedState}
                >
                  <option value="">Select a state</option>
                  {selectedState && !NIGERIAN_STATES.includes(selectedState) && <option value={selectedState}>{selectedState}</option>}
                  {NIGERIAN_STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </Select>
                <div className="sm:col-span-2">
                  <Input
                    autoComplete="street-address"
                    defaultValue={chosenAddress?.street ?? ""}
                    id="checkout-address"
                    label="Street address"
                    name="streetAddress"
                    placeholder="e.g. 15 Admiralty Way, Lekki Phase 1"
                    required
                  />
                </div>
                <Input
                  autoComplete="address-line2"
                  defaultValue={chosenAddress?.apartment ?? ""}
                  id="checkout-apartment"
                  label="Apartment, suite, unit (optional)"
                  name="apartment"
                />
                <Input
                  autoComplete="address-level2"
                  id="checkout-city"
                  label="Town / City"
                  name="city"
                  onChange={(e) => setCity(e.target.value)}
                  required
                  value={city}
                />
              </div>
            </section>

            {/* Payment Method */}
            <section
              aria-labelledby="payment-details-heading"
              className="rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm"
            >
              <h2
                className="text-xl font-semibold text-foreground"
                id="payment-details-heading"
              >
                2. Payment
              </h2>
              <p className="mt-1 text-sm text-muted">
                We prepare your order as soon as payment is in.
              </p>

              <div className="mt-5 grid gap-3">
                {/* Paystack Option */}
                {settings.paystack_enabled && (
                <label
                  className={`flex cursor-pointer items-start gap-4 rounded-lg border p-4 transition-all ${
                    paymentMethod === "paystack"
                      ? "border-brand-copper bg-brand-copper/5 shadow-sm"
                      : "border-border hover:border-brand-copper/50"
                  }`}
                >
                  <input
                    checked={paymentMethod === "paystack"}
                    className="mt-1 size-4 accent-[var(--brand-copper)]"
                    name="paymentMethod"
                    onChange={() => setChosenMethod("paystack")}
                    type="radio"
                    value="paystack"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        Pay with Paystack
                      </span>
                      <span className="rounded bg-brand-copper/10 px-2 py-0.5 text-xs font-semibold text-brand-copper">
                        Instant Confirmation
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted leading-relaxed">
                      Pay securely on Paystack&apos;s page. Your items are held for {paymentWindowMinutes} minutes
                      while you pay; unpaid orders are then cancelled automatically.
                    </p>
                  </div>
                </label>
                )}

                {settings.bank_transfer_enabled && (
                  <label
                    className={`flex cursor-pointer items-start gap-4 rounded-lg border p-4 transition-all ${
                      paymentMethod === "bank_transfer"
                        ? "border-brand-copper bg-brand-copper/5 shadow-sm"
                        : "border-border hover:border-brand-copper/50"
                    }`}
                  >
                    <input
                      checked={paymentMethod === "bank_transfer"}
                      className="mt-1 size-4 accent-[var(--brand-copper)]"
                      name="paymentMethod"
                      onChange={() => setChosenMethod("bank_transfer")}
                      type="radio"
                      value="bank_transfer"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">Direct bank transfer</span>
                        <span className="rounded bg-surface px-2 py-0.5 text-xs font-medium text-foreground">
                          Checked by our team
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted leading-relaxed">
                        Transfer to ABV&apos;s account, then upload the receipt here. Your order is placed with it,
                        and we prepare it once the money is confirmed.
                      </p>
                    </div>
                  </label>
                )}

                {settings.bank_transfer_enabled && paymentMethod === "bank_transfer" && (
                  <CheckoutBankTransfer
                    amountKobo={totalKobo}
                    amountReady={Boolean(selectedState) && !isQuoting && quotedAddress === `${selectedState}\n${city.trim()}`}
                    disabled={isSubmitting}
                    note={receiptNote}
                    onNote={setReceiptNote}
                    onReceipt={setReceipt}
                    receipt={receipt}
                  />
                )}

              </div>
            </section>
          </div>

          {/* Order Summary Sidebar */}
          <aside
            aria-labelledby="checkout-summary-heading"
            className="rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm sticky top-6"
          >
            <h2
              className="text-xl font-semibold text-foreground"
              id="checkout-summary-heading"
            >
              Order summary
            </h2>

            <ul className="mt-5 max-h-72 overflow-y-auto divide-y divide-border border-y border-border pr-1">
              {orderLines.map((item) => {
                const name = item.product.name;
                const image = item.product.imageUrl ?? "/assets/abv-logo.png";
                return (
                  <li
                    className="flex items-center gap-3 py-3"
                    key={item.variantId}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-surface border border-border">
                      <Image
                        alt={name}
                        className="object-contain p-1"
                        fill
                        sizes="56px"
                        src={image}
                        unoptimized
                      />
                      <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {name}
                      </p>
                      {Object.entries(item.options).length > 0 && (
                        <p className="text-xs text-muted truncate">
                          {Object.entries(item.options)
                            .map(([key, val]) => `${key}: ${val}`)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium text-foreground">
                      {formatNaira(Number(item.lineTotalKobo) / 100)}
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
                <dt className="text-muted">
                  Delivery to {selectedState || "select a state"} {isQuoting ? "(calculating...)" : ""}
                </dt>
                <dd className="font-medium text-foreground">
                  {freeDelivery ? (
                    <span className="text-success">
                      {deliveryFeeKobo > 0 && (
                        <span className="mr-1.5 text-muted line-through">{formatNaira(deliveryFeeKobo / 100)}</span>
                      )}
                      Free
                    </span>
                  ) : (
                    formatNaira(deliveryFee)
                  )}
                </dd>
              </div>
              {coupon && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">
                    Coupon <span className="font-mono">{coupon.code}</span>
                  </dt>
                  <dd className="font-medium text-success">-{formatNaira(discountKobo / 100)}</dd>
                </div>
              )}
              <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                <dt className="font-bold text-foreground">Total</dt>
                <dd className="font-bold text-foreground text-lg text-brand-copper">
                  {formatNaira(total)}
                </dd>
              </div>
            </dl>

            <CouponField
              applied={coupon}
              disabled={isSubmitting}
              onApply={async (code) => {
                setCouponNotice("");
                setCoupon(await previewCoupon(code));
              }}
              onRemove={() => setCoupon(null)}
            />
            {couponNotice && (
              <p className="mt-2 text-xs text-muted" role="status">
                {couponNotice}
              </p>
            )}

            {deliveryQuoteError && (
              <div className="mt-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-xs text-danger" role="alert">
                {deliveryQuoteError}
              </div>
            )}

            {(unavailableLines.length > 0 || stockProblems.length > 0) && (
              <div className="mt-4 grid gap-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900" role="status">
                {unavailableLines.length > 0 && (
                  <p>
                    Not included, no longer available:{" "}
                    {unavailableLines.map((item) => item.product.name).join(", ")}.
                  </p>
                )}
                {stockProblems.length > 0 && (
                  <p>
                    Not enough stock for {stockProblems.map((item) => item.product.name).join(", ")}.{" "}
                    <Link className="font-semibold underline" href="/cart">
                      Fix it in your cart
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}

            {errorMessage && (
              <div className="mt-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-xs text-danger" role="alert">
                {errorMessage}
              </div>
            )}

            <Button
              className="mt-6 w-full py-3 text-base font-semibold"
              disabled={
                isSubmitting ||
                isLoadingCart ||
                orderLines.length === 0 ||
                stockProblems.length > 0 ||
                (paymentMethod === "bank_transfer" && !receipt) ||
                isQuoting ||
                !selectedState ||
                quotedAddress !== `${selectedState}\n${city.trim()}` ||
                Boolean(deliveryQuoteError)
              }
              type="submit"
            >
              {isSubmitting
                ? "Processing order..."
                : paymentMethod === "bank_transfer"
                  ? receipt
                    ? "Place order with receipt"
                    : "Upload your receipt to place the order"
                  : `Pay ${formatNaira(total)} with Paystack`}
            </Button>

            <p className="mt-3 text-center text-xs leading-5 text-muted">
              {paymentMethod === "bank_transfer"
                ? "We check the receipt against our account, then accept your order."
                : "You will be taken to Paystack to pay securely."}
            </p>
          </aside>
        </form>
      </Container>
    </main>
  );
}
