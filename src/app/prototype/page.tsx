import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";

const SCREENS = [
  { href: "/prototype/sell", title: "New store sale", text: "Record a walk-in sale: search or scan items, optional customer, cash / POS (terminal + reference) / split, discounts with permission, then the receipt. Stock comes off straight away." },
  { href: "/prototype/sales", title: "Sales records", text: "Online (Paystack, bank transfer) and in-store (cash, each POS) sales together, with clear payment badges, filters and Excel / PDF export." },
  { href: "/prototype/till", title: "Till: open & close", text: "Each person opens their till (counting their starting cash) before selling; sales are recorded under them. Closing shows what they should hand over, then everything clears for the next session." },
  { href: "/prototype/settings/pos", title: "Settings · POS terminals", text: "Admins add and edit the shop's POS machines: name, where it is, terminal ID, provider, and the account it pays into." },
  { href: "/prototype/stock", title: "Stock", text: "The existing Stock page plus: in-store sales in each item's history, counts to review, receiving stock by scanning, printing labels and linking supplier barcodes." },
  { href: "/prototype/reports/categories", title: "Category reports", text: "Sales, profit and margin for each category vs the previous period, online vs in-store. Open one category for its full report." },
  { href: "/prototype/finance", title: "Finance", text: "Money received by channel, method and POS terminal, fees, profit, and Excel / PDF export." },
  { href: "/prototype/products/cost-price", title: "Cost price on products", text: "How cost price sits next to price on the existing product page (main cost, plus per colour if different)." },
];

export default function PrototypeHome() {
  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Prototype · round 3"
        title="In-store sales, category reports and exports"
        description="A clickable preview built with the real admin components and sample data. Things you do here (opening the till, sales, stock changes) carry across the screens until you refresh. Use “signed in as” at the top to see the Super Admin, Admin and sales staff views."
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

      <Card className="grid gap-3">
        <h2 className="text-lg font-semibold text-foreground">How scanning works</h2>
        <ol className="grid gap-2 text-sm leading-6 text-foreground/85">
          <li><strong>1. Every size and colour already has its own code.</strong> The system gives each one a code when the product is created (e.g. KEMI-HEELS-NUDE-38), so a size 38 and a size 40 are never confused.</li>
          <li><strong>2. We print our own labels.</strong> From the Stock page, print a label (logo, name, colour, size, price, barcode) for each unit or shelf. Normal A4 label sheets work; a small label printer is faster.</li>
          <li><strong>3. Supplier barcodes are optional.</strong> If an item arrives with a barcode on its tag, staff scan it once to link it to that exact colour and size. After that, scanning the supplier tag works too.</li>
          <li><strong>4. Scanning uses the phone or tablet camera</strong>, or a cheap USB/Bluetooth scanner. It&apos;s used to <em>sell</em> (adds the item to the sale), to <em>receive stock</em> (each scan adds 1 unit) and to <em>find</em> an item.</li>
          <li><strong>5. It doesn&apos;t create products.</strong> A new product still needs its photos, name and prices on the product page as today; once created, its labels can be printed straight away.</li>
        </ol>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Decisions so far</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-foreground/85">
          <li>• Staff must open their till before recording a sale; each sale is recorded under that person until they close it.</li>
          <li>• Admins add and edit POS terminals in Settings; old ones are switched off, not deleted.</li>
          <li>• Every report has date filters (today, last 7 / 30 days, this or last month, or any dates).</li>
          <li>• Cost price, profit and margin are visible to the Super Admin only.</li>
          <li>• In-store sales take stock off the same count as the website, the moment the sale is completed.</li>
          <li>• If the system shows too little stock, the sale still goes through and is flagged on the Stock page to recount.</li>
          <li>• POS payments need the terminal and the reference from the POS slip.</li>
          <li>• Discounts at the counter need the “give discounts” permission and a reason.</li>
          <li>• One sale can be paid part cash, part POS.</li>
          <li>• Customer name and phone are optional; a matching phone links the sale to that customer’s online account.</li>
          <li>• Products with no stock left disappear from the shop lists, categories, search and homepage; their page still opens from a saved link with “Tell me when it’s back”.</li>
          <li>• Each sale saves its cost price, so profit stays right even if costs change later. Test data is wiped before launch.</li>
        </ul>
      </Card>
    </div>
  );
}
