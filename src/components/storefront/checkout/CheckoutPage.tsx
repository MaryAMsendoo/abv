"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";
import { products } from "@/data/products";
import { formatNaira } from "@/lib/currency";
import { calculateSubtotal } from "@/lib/order-pricing";
import {
  createCheckoutOrder,
  fetchDeliveryQuote,
  initializePaystackPayment,
  uploadPaymentReceipt,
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
  const { cartItems, clearCart, isHydrated } = useStorefrontState();

  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "bank_transfer">("paystack");
  const [selectedState, setSelectedState] = useState("Lagos");
  const [city, setCity] = useState("Ikeja");
  const [deliveryFee, setDeliveryFee] = useState(2500);
  const [isQuoting, setIsQuoting] = useState(false);

  // Bank transfer receipt state
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [bankNote, setBankNote] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const subtotal = calculateSubtotal(cartItems);
  const total = subtotal + deliveryFee;

  // Fetch delivery quote when state or city changes
  useEffect(() => {
    let active = true;
    async function updateQuote() {
      if (!selectedState) return;
      setIsQuoting(true);
      try {
        const quote = await fetchDeliveryQuote(selectedState, city);
        if (active) {
          setDeliveryFee(quote.feeNaira);
        }
      } catch {
        if (active) {
          setDeliveryFee(selectedState.toLowerCase().includes("lagos") ? 2500 : 4000);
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

  function handleReceiptChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage("Receipt screenshot must be 10MB or smaller.");
        return;
      }
      setReceiptFile(file);
      setReceiptPreview(URL.createObjectURL(file));
      setErrorMessage("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!account) {
      setErrorMessage("Please sign in or create an account to proceed with checkout.");
      return;
    }

    if (cartItems.length === 0) {
      setErrorMessage("Your cart is empty. Add a product before checkout.");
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

    if (paymentMethod === "bank_transfer" && !receiptFile) {
      setErrorMessage("Please select and upload a screenshot of your bank transfer receipt.");
      return;
    }

    setIsSubmitting(true);

    try {
      let receiptUrl: string | undefined = undefined;

      // 1. If bank transfer, upload receipt image
      if (paymentMethod === "bank_transfer" && receiptFile) {
        const uploadRes = await uploadPaymentReceipt(receiptFile);
        receiptUrl = uploadRes.url;
      }

      // 2. Prepare order items
      const items = cartItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      // 3. Create order on backend
      const order = await createCheckoutOrder({
        recipientName: fullName,
        recipientEmail: email,
        recipientPhone: phone,
        street: streetAddress,
        apartment: apartment || undefined,
        city: cityName,
        state: selectedState,
        paymentMethod,
        paymentReceiptUrl: receiptUrl,
        bankTransferNote: bankNote || undefined,
        items,
      });

      // Clear local cart
      clearCart();

      // 4. Handle Payment Flow
      if (paymentMethod === "paystack") {
        const callbackUrl = `${window.location.origin}/checkout/verify`;
        const paystackInit = await initializePaystackPayment(order.id, callbackUrl);
        // Redirect to Paystack secure checkout
        window.location.href = paystackInit.authorizationUrl;
      } else {
        // Direct bank transfer with receipt
        router.push(`/order-confirmation/${order.id}`);
      }
    } catch (error: any) {
      console.error("Checkout submission failed", error);
      setErrorMessage(
        error.message || "We could not complete your order. Please try again.",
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
          description="Enter your delivery details and choose your preferred payment method."
          eyebrow="Order fulfillment"
          title="Checkout"
        />

        {!account && (
          <div className="mt-4 rounded-lg border border-brand-copper/30 bg-brand-copper/5 p-4 text-sm flex flex-wrap items-center justify-between gap-3">
            <p className="text-foreground">
              <strong>Have an account?</strong> Sign in to auto-fill your saved addresses and track this order.
            </p>
            <ButtonLink className="!min-h-9 !px-4 !text-xs" href="/login?returnUrl=/checkout" variant="secondary">
              Sign in now
            </ButtonLink>
          </div>
        )}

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
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Input
                  autoComplete="name"
                  defaultValue={account?.fullName ?? ""}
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
                  defaultValue={account?.phone ?? ""}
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
                  {NIGERIAN_STATES.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </Select>
                <div className="sm:col-span-2">
                  <Input
                    autoComplete="street-address"
                    id="checkout-address"
                    label="Street address"
                    name="streetAddress"
                    placeholder="e.g. 15 Admiralty Way, Lekki Phase 1"
                    required
                  />
                </div>
                <Input
                  autoComplete="address-line2"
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
                2. Choose payment method
              </h2>
              <p className="mt-1 text-sm text-muted">
                Select your preferred way to complete payment for this order.
              </p>

              <div className="mt-5 grid gap-3">
                {/* Paystack Option */}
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
                    onChange={() => setPaymentMethod("paystack")}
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
                      Pay securely with Debit Card (Mastercard, Visa, Verve), Bank Transfer, or USSD via Paystack.
                    </p>
                  </div>
                </label>

                {/* Direct Bank Transfer Option */}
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
                    onChange={() => setPaymentMethod("bank_transfer")}
                    type="radio"
                    value="bank_transfer"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        Manual Bank Transfer
                      </span>
                      <span className="rounded bg-surface px-2 py-0.5 text-xs font-medium text-foreground">
                        Upload Receipt
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted leading-relaxed">
                      Make a direct transfer to our company bank account and upload a screenshot or photo of your receipt.
                    </p>
                  </div>
                </label>
              </div>

              {/* Bank Transfer Details & Receipt Uploader */}
              {paymentMethod === "bank_transfer" && (
                <div className="mt-6 rounded-lg border border-border bg-surface-subtle p-5">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                    Bank Account Details
                  </h3>
                  <div className="mt-3 grid gap-2 rounded-md border border-border bg-white p-4 text-sm sm:grid-cols-3">
                    <div>
                      <span className="text-xs text-muted block">Bank Name</span>
                      <span className="font-semibold text-foreground">Guaranty Trust Bank</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted block">Account Number</span>
                      <span className="font-mono font-bold text-brand-copper text-base">0123456789</span>
                    </div>
                    <div>
                      <span className="text-xs text-muted block">Account Name</span>
                      <span className="font-semibold text-foreground">Attractions by Vera Ltd</span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label className="block text-sm font-semibold text-foreground">
                      Upload Payment Receipt Screenshot <span className="text-danger">*</span>
                    </label>
                    <p className="mt-0.5 text-xs text-muted">
                      Upload the screenshot or receipt confirming your transfer of {formatNaira(total)} (PNG, JPEG, WebP up to 10MB).
                    </p>

                    <div className="mt-3 flex items-center gap-4">
                      <label className="cursor-pointer inline-flex items-center justify-center rounded-md border border-border bg-white px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface shadow-sm transition-colors">
                        <span>Choose Receipt Image</span>
                        <input
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={handleReceiptChange}
                          type="file"
                        />
                      </label>
                      {receiptFile && (
                        <span className="text-xs text-muted truncate max-w-xs">
                          {receiptFile.name}
                        </span>
                      )}
                    </div>

                    {receiptPreview && (
                      <div className="mt-4 relative size-32 overflow-hidden rounded-md border border-border bg-white">
                        <Image
                          alt="Receipt preview"
                          className="object-cover"
                          fill
                          src={receiptPreview}
                        />
                      </div>
                    )}

                    <div className="mt-4">
                      <Input
                        id="checkout-bank-note"
                        label="Transfer note or sender name (optional)"
                        name="bankTransferNote"
                        onChange={(e) => setBankNote(e.target.value)}
                        placeholder="e.g. Sent from Jane Doe GTB mobile app"
                        value={bankNote}
                      />
                    </div>
                  </div>
                </div>
              )}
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
              {cartItems.map((item) => {
                const product = products.find(
                  (entry) => entry.id === item.productId,
                );

                const name = product?.name ?? "Attraction Fashion Item";
                const image = product?.image ?? "/brand/logo.svg";
                const price = product?.price ?? 0;

                return (
                  <li
                    className="flex items-center gap-3 py-3"
                    key={item.key}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-surface border border-border">
                      <Image
                        alt={name}
                        className="object-contain p-1"
                        fill
                        sizes="56px"
                        src={image}
                      />
                      <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-white">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {name}
                      </p>
                      {Object.entries(item.variants).length > 0 && (
                        <p className="text-xs text-muted truncate">
                          {Object.entries(item.variants)
                            .map(([key, val]) => `${key}: ${val}`)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium text-foreground">
                      {formatNaira(price * item.quantity)}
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
                  Delivery to {selectedState} {isQuoting ? "(calculating...)" : ""}
                </dt>
                <dd className="font-medium text-foreground">
                  {formatNaira(deliveryFee)}
                </dd>
              </div>
              <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                <dt className="font-bold text-foreground">Total</dt>
                <dd className="font-bold text-foreground text-lg text-brand-copper">
                  {formatNaira(total)}
                </dd>
              </div>
            </dl>

            {errorMessage && (
              <div className="mt-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-xs text-danger" role="alert">
                {errorMessage}
              </div>
            )}

            <Button
              className="mt-6 w-full py-3 text-base font-semibold"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? "Processing order..."
                : paymentMethod === "paystack"
                  ? `Pay ${formatNaira(total)} with Paystack`
                  : `Submit Order & Receipt (${formatNaira(total)})`}
            </Button>

            <p className="mt-3 text-center text-xs leading-5 text-muted">
              {paymentMethod === "paystack"
                ? "You will be redirected to Paystack to complete your secure payment."
                : "Your receipt will be verified by staff before shipping."}
            </p>
          </aside>
        </form>
      </Container>
    </main>
  );
}
