"use client";

import { phoneHref, usePublicSettings } from "@/lib/public-settings";

/** Store contact details from Admin -> Settings -> Store profile. */
export function FooterContact() {
  const settings = usePublicSettings();

  return (
    <address className="mt-4 space-y-2 text-sm not-italic leading-6 text-white/80">
      {settings.store_address && <p>{settings.store_address}</p>}
      <a className="block hover:text-brand-gold" href={`mailto:${settings.support_email}`}>
        {settings.support_email}
      </a>
      <a className="block hover:text-brand-gold" href={phoneHref(settings.support_phone)}>
        {settings.support_phone}
      </a>
    </address>
  );
}
