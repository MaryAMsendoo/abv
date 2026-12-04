"use client";

import { ServiceHighlights } from "@/components/storefront/home/ServiceHighlights";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { Container } from "@/components/ui/Container";
import { PageHeading } from "@/components/ui/PageHeading";
import { ContactForm } from "./ContactForm";
import { phoneHref, usePublicSettings } from "@/lib/public-settings";

/** "+234 803 785 8334" → "2348037858334" for a WhatsApp link. */
function whatsappNumber(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
}

export function ContactPage() {
  const store = usePublicSettings();
  const whatsapp = whatsappNumber(store.support_phone);

  const ways = [
    {
      title: "WhatsApp",
      text: "Chat with us about a product or your order.",
      action: "Message us",
      href: `https://wa.me/${whatsapp}`,
      external: true,
    },
    {
      title: "Call us",
      text: store.support_phone,
      action: "Call now",
      href: phoneHref(store.support_phone),
      external: false,
    },
    {
      title: "Email",
      text: store.support_email,
      action: "Send an email",
      href: `mailto:${store.support_email}`,
      external: false,
    },
    {
      title: "Visit the store",
      text: store.store_address,
      action: "Open in Google Maps",
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.store_address)}`,
      external: true,
    },
  ];

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container wide>
        <StoreBreadcrumb currentPage="Contact" />
        <PageHeading
          description="Questions about a product or an order? Reach us any of these ways. Have your order number ready if it's about an order."
          eyebrow={store.store_name}
          title="Contact us"
        />

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map((way) => (
            <li className="flex flex-col rounded-lg border border-border bg-white p-5" key={way.title}>
              <h2 className="text-lg font-semibold text-foreground">{way.title}</h2>
              <p className="mt-2 flex-1 break-words text-sm leading-6 text-muted">{way.text}</p>
              <a
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full border border-foreground px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-white"
                href={way.href}
                {...(way.external ? { rel: "noreferrer", target: "_blank" } : {})}
              >
                {way.action}
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-8 max-w-3xl sm:mt-10" id="message">
          <ContactForm />
        </div>

        <div className="mt-10 sm:mt-14">
          <ServiceHighlights />
        </div>
      </Container>
    </main>
  );
}
