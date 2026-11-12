"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { unsubscribe } from "@/services/messagesApi";

/** The link at the bottom of offer emails: turns offers off, no sign-in needed. */
export function UnsubscribePage() {
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<"working" | "done" | "invalid">("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!/^[0-9a-f-]{36}$/i.test(token)) {
      setState("invalid");
      return;
    }
    unsubscribe(token)
      .then(() => setState("done"))
      .catch(() => setState("invalid"));
  }, [token]);

  return (
    <main className="flex-1 py-12 sm:py-16" id="main-content">
      <Container>
        <div className="mx-auto max-w-lg rounded-lg border border-border bg-white p-6 text-center sm:p-8">
          {state === "working" && (
            <p className="text-sm text-muted" role="status">
              Unsubscribing…
            </p>
          )}
          {state === "done" && (
            <>
              <h1 className="text-2xl font-semibold text-foreground">You&apos;re unsubscribed</h1>
              <p className="mt-3 text-sm leading-6 text-muted">
                We won&apos;t send you offers or news any more. You&apos;ll still get emails about your orders and your
                account. Changed your mind? Turn offers back on in your account&apos;s Email preferences.
              </p>
              <ButtonLink className="mt-6" href="/shop" variant="secondary">
                Back to the shop
              </ButtonLink>
            </>
          )}
          {state === "invalid" && (
            <>
              <h1 className="text-2xl font-semibold text-foreground">This link didn&apos;t work</h1>
              <p className="mt-3 text-sm leading-6 text-muted">
                It may be incomplete. Sign in and turn offers off in your account&apos;s Email preferences instead.
              </p>
              <ButtonLink className="mt-6" href="/account/emails" variant="secondary">
                Email preferences
              </ButtonLink>
            </>
          )}
        </div>
      </Container>
    </main>
  );
}
