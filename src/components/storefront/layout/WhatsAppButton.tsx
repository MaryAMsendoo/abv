"use client";

import { usePathname } from "next/navigation";
import { usePublicSettings, whatsappHref } from "@/lib/public-settings";

/** WhatsApp's mark, drawn in white on the green button. */
export function WhatsAppMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}

/**
 * The floating "Chat with us" button. Hidden when Settings has no WhatsApp
 * number, and on checkout so nothing covers the pay button. On phones it
 * sits above the bottom bar.
 */
export function WhatsAppButton() {
  const { whatsapp_number: number } = usePublicSettings();
  const pathname = usePathname();
  if (!number || pathname.startsWith("/checkout")) return null;
  // On phones, product pages have an Add to cart bar above the bottom tabs.
  const raised = pathname.startsWith("/products/");

  return (
    <a
      aria-label="Chat with us on WhatsApp"
      className={`group fixed right-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] p-3 text-white shadow-lg shadow-black/20 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E] md:bottom-6 md:right-6 ${
        raised ? "bottom-[calc(9rem+env(safe-area-inset-bottom,0px))]" : "bottom-[calc(5rem+env(safe-area-inset-bottom,0px))]"
      }`}
      href={whatsappHref(number, "Hello Attractions by Vera, I have a question.")}
      rel="noopener noreferrer"
      target="_blank"
    >
      <WhatsAppMark className="size-7" />
      <span className="hidden pr-1 text-sm font-semibold md:inline">Chat with us</span>
    </a>
  );
}
