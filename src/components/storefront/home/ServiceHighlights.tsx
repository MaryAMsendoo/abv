import { Icon, type IconName } from "@/components/shared/Icon";

const highlights: {
  title: string;
  description: string;
  icon: IconName;
}[] = [
  {
    title: "Free and fast delivery",
    description: "Free delivery for orders over NGN 140,000",
    icon: "package",
  },
  {
    title: "24/7 customer service",
    description: "Friendly customer support",
    icon: "users",
  },
  {
    title: "Money back guarantee",
    description: "Returns within 30 days",
    icon: "shield",
  },
];

export function ServiceHighlights() {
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
