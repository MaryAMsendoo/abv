"use client";

import { Icon, type IconName } from "@/components/shared/Icon";
import { usePublicSettings } from "@/lib/public-settings";

/** Promises the store actually keeps; the problem window follows Settings. */
export function ServiceHighlights() {
  const settings = usePublicSettings();
  const highlights: { title: string; description: string; icon: IconName }[] = [
    {
      title: "Delivery across Nigeria",
      description: "The delivery fee for your state is shown before you pay",
      icon: "package",
    },
    {
      title: "Secure payment",
      description: "Pay with Paystack or by bank transfer",
      icon: "shield",
    },
    {
      title: "Help after delivery",
      description: `Report a problem within ${settings.problem_report_days} days and our team will help`,
      icon: "users",
    },
  ];
  return (
    <section aria-label="Shopping benefits" className="grid gap-8 py-10 sm:grid-cols-3 sm:gap-4 sm:py-12">
      {highlights.map((highlight) => (
        <div className="flex flex-col items-center text-center" key={highlight.title}>
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-[#b85c28]/10 text-brand-copper">
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-copper text-white">
              <Icon className="size-5" name={highlight.icon} />
            </span>
          </span>
          <h2 className="mt-3 text-base font-semibold text-foreground">
            {highlight.title}
          </h2>
          <p className="mt-1 text-xs text-muted">{highlight.description}</p>
        </div>
      ))}
    </section>
  );
}
