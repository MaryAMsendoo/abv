"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { verifyPaystackPayment } from "@/services/storefrontApi";

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const reference = searchParams.get("reference") || searchParams.get("trxref");
  const orderId = searchParams.get("orderId");

  useEffect(() => {
    if (!reference) {
      setStatus("error");
      setErrorMessage("No transaction reference provided in payment callback.");
      return;
    }

    let isMounted = true;

    async function verify() {
      try {
        const result = await verifyPaystackPayment(reference as string, orderId ?? undefined);
        if (!isMounted) return;

        if (result.verified && result.order) {
          setStatus("success");
          router.replace(`/order-confirmation/${result.order.id}`);
        } else {
          setStatus("error");
          setErrorMessage("Payment verification was not successful. Please check your bank or contact support.");
        }
      } catch (error) {
        if (!isMounted) return;
        setStatus("error");
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to verify transaction.",
        );
      }
    }

    void verify();

    return () => {
      isMounted = false;
    };
  }, [orderId, reference, router]);

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-md text-center py-12">
        <div className="inline-block size-10 animate-spin rounded-full border-4 border-brand-copper border-t-transparent" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">Verifying payment...</h2>
        <p className="mt-2 text-sm text-muted">
          Please wait while we confirm your Paystack payment reference ({reference}).
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-danger/30 bg-danger/5 p-6 text-center">
        <h2 className="text-lg font-semibold text-danger">Payment Verification Failed</h2>
        <p className="mt-2 text-sm text-foreground/80">{errorMessage}</p>
        <div className="mt-6 flex justify-center gap-3">
          <ButtonLink
            href={
              orderId
                ? `/order-confirmation/${encodeURIComponent(orderId)}`
                : "/account/orders"
            }
            variant="secondary"
          >
            View order status
          </ButtonLink>
          <ButtonLink href="/shop" variant="outline">
            Browse shop
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md text-center py-12">
      <h2 className="text-lg font-semibold text-success">Payment Confirmed!</h2>
      <p className="mt-2 text-sm text-muted">Redirecting you to your order confirmation...</p>
    </div>
  );
}

export default function CheckoutVerifyPage() {
  return (
    <main className="flex-1 py-12" id="main-content">
      <Container>
        <div className="mb-8">
          <PageHeading eyebrow="Payment confirmation" title="Order Payment" />
        </div>
        <Suspense
          fallback={
            <div className="text-center py-12 text-sm text-muted">
              Loading verification...
            </div>
          }
        >
          <VerifyContent />
        </Suspense>
      </Container>
    </main>
  );
}
