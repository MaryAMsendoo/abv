"use client";

import { useState, type FormEvent } from "react";
import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { phoneHref, usePublicSettings } from "@/lib/public-settings";

export function ContactPage() {
  const [message, setMessage] = useState("");
  const store = usePublicSettings();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(
      "Messages cannot be sent from this page yet. Please contact us by email or phone.",
    );
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container wide>
        <StoreBreadcrumb currentPage="Contact" />
        <PageHeading
          description="Use the contact details below to get in touch."
          eyebrow="Attraction by Vera"
          title="Contact us"
        />
        <p className="mt-4 rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground">
          Messages cannot be sent from this form yet. Please email or call us
          directly.
        </p>

        <div className="mt-8 grid gap-10 lg:grid-cols-[0.75fr_1.5fr] lg:gap-16">
          <section aria-label="Contact details" className="grid gap-7">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Call us</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Speak with the store using the listed phone number.
              </p>
              <a
                className="mt-2 inline-block font-semibold text-foreground hover:text-brand-copper"
                href={phoneHref(store.support_phone)}
              >
                {store.support_phone}
              </a>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Write to us</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Contact the store by email.
              </p>
              <a
                className="mt-2 inline-block break-all font-semibold text-foreground hover:text-brand-copper"
                href={`mailto:${store.support_email}`}
              >
                {store.support_email}
              </a>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Store address
              </h2>
              <address className="mt-2 text-sm leading-6 text-muted not-italic">
                {store.store_address}
              </address>
            </div>
          </section>

          <section aria-labelledby="contact-form-heading">
            <h2
              className="text-xl font-semibold text-foreground"
              id="contact-form-heading"
            >
              Your enquiry
            </h2>
            <form className="mt-5 grid gap-5" onSubmit={handleSubmit}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  autoComplete="name"
                  id="contact-name"
                  label="Full name"
                  name="name"
                  required
                />
                <Input
                  autoComplete="email"
                  id="contact-email"
                  label="Email address"
                  name="email"
                  required
                  type="email"
                />
                <Input
                  autoComplete="tel"
                  id="contact-phone"
                  label="Phone number"
                  name="phone"
                  required
                  type="tel"
                />
              </div>
              <Textarea
                id="contact-message"
                label="Your message"
                name="message"
                required
                rows={7}
              />
              {message && (
                <p
                  aria-live="polite"
                  className="rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground"
                  role="status"
                >
                  {message}
                </p>
              )}
              <Button className="w-full sm:ml-auto sm:w-auto sm:min-w-52" type="submit">
                Prepare enquiry
              </Button>
            </form>
          </section>
        </div>
        <div className="mt-10 sm:mt-14">
          <ServiceHighlights />
        </div>
      </Container>
    </main>
  );
}
