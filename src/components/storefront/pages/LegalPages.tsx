"use client";

// Privacy policy and terms of use, written from how the shop actually works.
// Contact details and the problem-report window come from the store settings.
import Link from "next/link";
import type { ReactNode } from "react";
import { StoreBreadcrumb } from "@/components/storefront/layout/StoreBreadcrumb";
import { Container } from "@/components/ui/Container";
import { usePublicSettings } from "@/lib/public-settings";

const UPDATED = "4 December 2026";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <div className="grid gap-3 text-sm leading-7 text-muted sm:text-base">{children}</div>
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function Shell({ title, page, intro, children }: { title: string; page: string; intro: string; children: ReactNode }) {
  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <StoreBreadcrumb currentPage={page} />
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>
        <p className="mt-5 max-w-3xl text-sm leading-7 text-muted sm:text-base">{intro}</p>
        <div className="mt-8 grid max-w-3xl gap-8">{children}</div>
      </Container>
    </main>
  );
}

function Contact() {
  const store = usePublicSettings();
  return (
    <p>
      Email <a className="font-semibold text-brand-copper" href={`mailto:${store.support_email}`}>{store.support_email}</a>, call{" "}
      {store.support_phone}, or use the <Link className="font-semibold text-brand-copper" href="/contact">contact form</Link>.
    </p>
  );
}

export function PrivacyPage() {
  const store = usePublicSettings();
  return (
    <Shell
      intro={`This explains what ${store.store_name} collects when you shop with us, why, who it is shared with, and what you can ask us to do with it. We follow the Nigeria Data Protection Act 2023.`}
      page="Privacy Policy"
      title="Privacy Policy"
    >
      <Section title="What we collect">
        <List
          items={[
            "Your account: name, email address, phone number and password (stored scrambled, never readable, even by us).",
            "Delivery details: the addresses you save or enter at checkout.",
            "Your orders: what you bought, prices, payments, delivery updates, cancellations, refunds and any problem you report.",
            "Bank transfer receipts you upload, so our team can check the money arrived.",
            "Messages you send us from the Contact page, and reviews or photos you post on products.",
            "Your choices: wishlist, \"tell me when it's back\" alerts and whether you want our offers by email.",
            "When you shop in our store, the name and phone number you give at the till (optional).",
          ]}
        />
      </Section>
      <Section title="Why we use it">
        <List
          items={[
            "To take your order, deliver it and keep you updated by email.",
            "To confirm payments, give refunds and handle problems with an order.",
            "To keep your account safe, for example telling you about a sign-in from a new device.",
            "To answer your messages.",
            "To send offers and news, only if you said yes. Every such email has a link to stop them, and you can change it in your account.",
            "To keep the records the law requires for sales and payments.",
          ]}
        />
      </Section>
      <Section title="Who we share it with">
        <p>We never sell your information. We share only what each service needs to do its job:</p>
        <List
          items={[
            "Paystack, when you pay by card or bank through Paystack. Your card details go straight to Paystack; we never see or keep them.",
            "Our email provider, to send your order and account emails.",
            "Whoever delivers your order: your name, phone number and delivery address.",
            "The companies that host our website, database and files, under strict security.",
          ]}
        />
      </Section>
      <Section title="Cookies and your device">
        <p>
          We use only the cookies needed to keep you signed in and protect your account. We don&apos;t use advertising or
          tracking cookies. Your browser also remembers your cart, wishlist and recently viewed items on your device.
        </p>
      </Section>
      <Section title="How long we keep it">
        <p>
          We keep your account while you have it. Order and payment records are kept as long as the law requires for
          business records, even if you close your account. Messages and receipts are kept as long as they are needed to
          help you.
        </p>
      </Section>
      <Section title="Your rights">
        <p>
          You can ask to see the information we hold about you, correct it, or delete your account. You can update your
          name, phone, addresses and email choices yourself in your account. For anything else, contact us and we&apos;ll
          reply within 30 days.
        </p>
        <Contact />
      </Section>
      <Section title="Keeping it safe">
        <p>
          Everything travels over secure (HTTPS) connections. Refunds and other money actions by staff need extra confirmation (two-step login or a PIN), and every staff action
          is recorded. Only staff who need your information to serve you can see it.
        </p>
      </Section>
      <Section title="Changes">
        <p>If we change this policy, we&apos;ll update the date at the top. Big changes will be emailed to you.</p>
      </Section>
    </Shell>
  );
}

export function TermsPage() {
  const store = usePublicSettings();
  return (
    <Shell
      intro={`These terms apply when you buy from ${store.store_name} online or in our store. By placing an order you agree to them.`}
      page="Terms of Use"
      title="Terms of Use"
    >
      <Section title="Your account">
        <p>
          Keep your password to yourself. You are responsible for orders placed from your account. Tell us straight away
          if you think someone else has used it.
        </p>
      </Section>
      <Section title="Prices and products">
        <List
          items={[
            "Prices are in naira (₦). The delivery fee for your state is shown before you pay.",
            "Sale prices last until the time shown on the product.",
            "We show items as accurately as we can. Colours can look slightly different on different screens.",
            "If an item turns out to be unavailable after you pay, we tell you and refund you in full.",
          ]}
        />
      </Section>
      <Section title="Paying">
        <List
          items={[
            "Card and bank payments through Paystack are confirmed straight away.",
            "For a direct bank transfer, send the exact amount shown and upload your receipt. We prepare your order once we have checked that the money arrived. If no receipt comes in time, the order is cancelled.",
            "In our store you can pay by cash or POS.",
          ]}
        />
      </Section>
      <Section title="Delivery">
        <p>
          We deliver across Nigeria. You can follow your order from your account. Please make sure your phone number and
          address are correct, so the delivery can reach you.
        </p>
      </Section>
      <Section title="Cancelling">
        <p>
          {store.customer_cancellation_enabled
            ? "You can cancel an order yourself from your account until we accept it. A paid order cancelled this way is refunded in full."
            : "To cancel an order, contact us as soon as possible. Once an order is on its way it can't be cancelled."}
        </p>
      </Section>
      <Section title="Problems with an order">
        <p>
          If something is wrong with your order (a wrong or damaged item, or something missing), report it from the order
          in your account within {store.problem_report_days} days of delivery, with a photo if you can. We&apos;ll look into it
          and put it right: a replacement, a refund, or another fair solution.
        </p>
      </Section>
      <Section title="Refunds">
        <p>
          Refunds go back the way you paid: to your card or bank through Paystack, or to your bank account for transfers.
          We email you when a refund is sent. Banks can take a few working days to show it.
        </p>
      </Section>
      <Section title="Reviews and messages">
        <p>
          Reviews and photos you post must be your own and honest. We may remove anything offensive, misleading or unrelated
          to the product.
        </p>
      </Section>
      <Section title="Questions">
        <Contact />
        <p>
          How we handle your information is explained in our{" "}
          <Link className="font-semibold text-brand-copper" href="/privacy">Privacy Policy</Link>.
        </p>
      </Section>
    </Shell>
  );
}
