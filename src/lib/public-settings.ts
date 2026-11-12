"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { storeContact } from "@/data/store-contact";

/** Settings the Super Admin controls that any visitor may read. */
export type PublicSettings = {
  store_name: string;
  support_email: string;
  support_phone: string;
  /** Empty hides WhatsApp. */
  whatsapp_number: string;
  store_address: string;
  product_reviews_enabled: boolean;
  /** Heart buttons and the wishlist page. */
  wishlist_enabled: boolean;
  /** Minutes a new online order waits for payment. */
  payment_window_minutes: number;
  /** Paystack offered at checkout (new orders). */
  paystack_enabled: boolean;
  /** Direct bank transfer offered at checkout. */
  bank_transfer_enabled: boolean;
  bank_transfer_hours: number;
  customer_cancellation_enabled: boolean;
  problem_report_days: number;
  minimum_order_naira: number;
  /** Items worth this much or more ship free; 0 means never. */
  free_delivery_from_naira: number;
  /** A coupon offered to first-time visitors; empty means none. */
  welcome_coupon_code: string;
};

// Shown until the server answers (and if it cannot be reached).
export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  store_name: "Attractions by Vera",
  support_email: storeContact.email,
  support_phone: storeContact.phone,
  whatsapp_number: "+234 805 778 9650",
  store_address: storeContact.address,
  product_reviews_enabled: true,
  wishlist_enabled: true,
  payment_window_minutes: 30,
  paystack_enabled: true,
  bank_transfer_enabled: false,
  bank_transfer_hours: 24,
  customer_cancellation_enabled: true,
  problem_report_days: 7,
  minimum_order_naira: 0,
  free_delivery_from_naira: 0,
  welcome_coupon_code: "",
};

let cached: PublicSettings | null = null;
let pending: Promise<PublicSettings> | null = null;

function load(): Promise<PublicSettings> {
  pending ??= api<{ data: Partial<PublicSettings> }>("/settings/public")
    .then(({ data }) => {
      cached = { ...DEFAULT_PUBLIC_SETTINGS, ...data };
      return cached;
    })
    .catch(() => {
      pending = null; // try again on the next page that asks
      return DEFAULT_PUBLIC_SETTINGS;
    });
  return pending;
}

/** Reads public settings once per page load and shares them. */
export function usePublicSettings(): PublicSettings {
  const [settings, setSettings] = useState<PublicSettings>(cached ?? DEFAULT_PUBLIC_SETTINGS);

  useEffect(() => {
    let active = true;
    void load().then((next) => {
      if (active) setSettings(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return settings;
}

/** "+234 803 785 8334" -> "+2348037858334" for tel: links. */
export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/**
 * A WhatsApp chat link with a message typed in. Numbers are written for
 * Nigeria: "0805 778 9650" and "+234 805 778 9650" both become 2348057789650.
 */
export function whatsappHref(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
