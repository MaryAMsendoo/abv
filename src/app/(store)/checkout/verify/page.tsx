"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { verifyPaystackPayment } from "@/services/storefrontApi";
import { useStorefrontState } from "@/context/StorefrontState";

/** How often, and how many times, to ask again while Paystack is processing. */
const RETRY_MS = 4_000;
const MAX_CHECKS = 15; // about a minute

type State = "checking" | "paid" | "processing" | "not_completed" | "failed" | "problem" | "error";

/** Checks before treating an unfinished ("abandoned") payment as not completed. */
const NOT_COMPLETED_CHECKS = 3;

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshCart } = useStorefrontState();
  const reference = searchParams.get("reference") || searchParams.get("trxref");
  const orderId = searchParams.get("orderId");
  const [state, setState] = useState<State>(reference ? "checking" : "error");
  const [message, setMessage] = useState(reference ? "" : "This page was opened without a payment reference.");
  const started = useRef(false);

  useEffect(() => {
    if (!reference || started.current) return;
    started.current = true;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function check(attempt: number) {
      try {
        const result = await verifyPaystackPayment(reference as string);
        if (cancelled) return;
        if (result.paid && result.outcome !== "refund_required") {
          setState("paid");
          // Paid: the cart's items are now in the order.
          refreshCart();
          router.replace(`/order-confirmation/${result.orderId}`);
          return;
        }
        if (result.outcome === "failed") {
          setState("failed");
          return;
        }
        if (result.outcome === "refund_required") {
          setState("problem");
          return;
        }
        if (result.outcome === "not_completed" && attempt >= NOT_COMPLETED_CHECKS) {
          setState("not_completed");
          return;
        }
        // Still processing (common for bank transfers): ask again shortly.
        if (attempt < MAX_CHECKS) {
          setState("checking");
          timer = setTimeout(() => void check(attempt + 1), RETRY_MS);
        } else {
          setState("processing");
        }
      } catch (error) {
        if (cancelled) return;
        setState("error");
        setMessage(error instanceof Error ? error.message : "We couldn't check your payment.");
      }
    }

    void check(1);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // Checked once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference, router]);

  const orderHref = orderId ? `/order-confirmation/${encodeURIComponent(orderId)}` : "/account/orders";

  if (state === "checking" || state === "paid") {
    return (
      <div className="mx-auto max-w-md py-12 text-center" role="status">
        <div className="inline-block size-10 animate-spin rounded-full border-4 border-brand-copper border-t-transparent" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          {state === "paid" ? "Payment received" : "Confirming your payment..."}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {state === "paid"
            ? "Taking you to your order..."
            : "This usually takes a few seconds. Please keep this page open."}
        </p>
      </div>
    );
  }

  const content: Record<Exclude<State, "checking" | "paid">, { title: string; body: string; tone: "warning" | "danger" }> = {
    processing: {
      title: "Your payment is still being processed",
      body: "Paystack hasn't confirmed it yet. You don't need to pay again: we'll keep checking, and your order page will update and we'll email you once it's confirmed.",
      tone: "warning",
    },
    not_completed: {
      title: "The payment wasn't completed",
      body: "It looks like the Paystack page was closed before paying. Nothing was taken and no order was placed. Your cart is saved, so you can check out again whenever you're ready.",
      tone: "warning",
    },
    failed: {
      title: "The payment didn't go through",
      body: "No money was taken and no order was placed. Your cart is saved: go back to checkout to try again.",
      tone: "danger",
    },
    problem: {
      title: "We received your payment, but there's a problem with the order",
      body: "Our team has been told and will contact you about a refund. You don't need to do anything.",
      tone: "warning",
    },
    error: {
      title: "We couldn't check your payment",
      body: message || "Please open your order page to see its latest status.",
      tone: "danger",
    },
  };
  const view = content[state];

  return (
    <div
      className={`mx-auto max-w-md rounded-lg border p-6 text-center ${
        view.tone === "danger" ? "border-danger/30 bg-danger/5" : "border-brand-copper/40 bg-brand-copper/5"
      }`}
      role="status"
    >
      <h2 className={`text-lg font-semibold ${view.tone === "danger" ? "text-danger" : "text-foreground"}`}>
        {view.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-foreground/80">{view.body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {state === "not_completed" || state === "failed" ? (
          <>
            <ButtonLink href="/checkout" variant="secondary">
              Back to checkout
            </ButtonLink>
            <ButtonLink href="/cart" variant="outline">
              View cart
            </ButtonLink>
          </>
        ) : (
          <>
            <ButtonLink href={orderHref} variant="secondary">
              View my order
            </ButtonLink>
            <ButtonLink href="/shop" variant="outline">
              Keep shopping
            </ButtonLink>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutVerifyPage() {
  return (
    <main className="flex-1 py-12" id="main-content">
      <Container>
        <div className="mb-8">
          <PageHeading eyebrow="Payment" title="Your payment" />
        </div>
        <Suspense fallback={<div className="py-12 text-center text-sm text-muted">Loading...</div>}>
          <VerifyContent />
        </Suspense>
      </Container>
    </main>
  );
}
