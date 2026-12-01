import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";

const SCREENS = [
  { href: "/prototype/sell", title: "New store sale", text: "Record a walk-in sale: search or scan items, optional customer, cash / POS / split payment, discounts with permission, stock shortfall warning, then the receipt." },
  { href: "/prototype/sales", title: "Sales records", text: "Online and in-store sales in one list, filterable by channel and payment, with Excel and PDF export. Click a sale to see its receipt." },
  { href: "/prototype/cash-up", title: "End-of-day cash-up", text: "Count the cash and read the POS terminal total at closing; the system compares them with recorded sales and flags differences." },
  { href: "/prototype/stock-review", title: "Stock to review", text: "Sales that went through when the system showed too little stock. An admin recounts and confirms the right figure." },
  { href: "/prototype/reports/categories", title: "Category reports", text: "Sales, profit and margin for each category, compared with the previous period, online vs in-store. Open one category for its full report." },
  { href: "/prototype/finance", title: "Finance", text: "Money received by channel and method (Paystack, bank transfer, cash, POS), profit, and Excel / PDF export." },
  { href: "/prototype/products/cost-price", title: "Product cost price", text: "Where the cost price is entered per item, so reports can show profit and margin." },
];

export default function PrototypeHome() {
  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Prototype"
        title="In-store sales, category reports and exports"
        description="A clickable preview of the new admin screens, built with the real admin components and sample data. Click around; nothing is saved. Comment on anything you'd like changed before we build it for real."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {SCREENS.map((screen) => (
          <Link className="group" href={screen.href} key={screen.href}>
            <Card className="h-full transition-colors group-hover:border-brand-copper/50">
              <h2 className="text-lg font-semibold text-foreground group-hover:text-brand-copper">{screen.title} →</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{screen.text}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Card>
        <h2 className="text-lg font-semibold text-foreground">Decisions already made</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-foreground/85">
          <li>• In-store sales deduct from the same stock as the website.</li>
          <li>• If the system shows too little stock, the sale still goes through and is flagged for review.</li>
          <li>• Discounts at the counter need the “give discounts” permission and a reason.</li>
          <li>• One sale can be paid part cash, part POS.</li>
          <li>• Customer name and phone are optional; a matching phone links the sale to that customer’s online account.</li>
        </ul>
      </Card>
    </div>
  );
}
