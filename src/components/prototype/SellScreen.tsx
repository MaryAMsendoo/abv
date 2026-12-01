"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { Icon } from "@/components/shared/Icon";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { categoryName, findItem, KNOWN_CUSTOMERS, type Sale, type SaleLine } from "./data";
import { OpenTillCard } from "./Till";
import { Receipt, ReceiptActions, ScanModal } from "./bits";
import { usePrototypeStore } from "./store";

type PayMode = "cash" | "pos" | "split";

function num(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** POS terminal + its reference: both required, so every POS payment can be traced. */
function PosFields({
  terminal,
  reference,
  onTerminal,
  onReference,
  idPrefix,
}: {
  terminal: string;
  reference: string;
  onTerminal: (value: string) => void;
  onReference: (value: string) => void;
  idPrefix: string;
}) {
  const { terminals } = usePrototypeStore();
  return (
    <div className="grid gap-3 rounded-md border border-border bg-surface-subtle p-3">
      <Select id={`${idPrefix}-terminal`} label="Which POS was used?" onChange={(event) => onTerminal(event.target.value)} required value={terminal}>
        <option value="">Choose the POS terminal</option>
        {terminals.filter((entry) => entry.active).map((entry) => (
          <option key={entry.id} value={entry.id}>{entry.name} · {entry.location}</option>
        ))}
      </Select>
      <Input
        id={`${idPrefix}-ref`}
        label="Reference on the POS slip"
        onChange={(event) => onReference(event.target.value.toUpperCase())}
        placeholder="e.g. RRN or STAN, at least 6 characters"
        required
        value={reference}
      />
      <p className="text-xs text-muted">Needed to match this payment to the terminal's records at cash-up.</p>
    </div>
  );
}

export function SellScreen() {
  const toast = useToast();
  const { items, recordSale, me, can, myShift } = usePrototypeStore();
  const canDiscount = can.discount;
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [discount, setDiscount] = useState<{ amount: number; reason: string } | null>(null);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountDraft, setDiscountDraft] = useState({ amount: "", reason: "" });
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [payMode, setPayMode] = useState<PayMode>("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [terminal, setTerminal] = useState("");
  const [posRef, setPosRef] = useState("");
  const [splitCash, setSplitCash] = useState("");
  const [splitPos, setSplitPos] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [done, setDone] = useState<Sale | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((entry) => !q || `${entry.product} ${entry.variant} ${entry.sku}`.toLowerCase().includes(q));
  }, [items, query]);

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const discountAmount = Math.min(discount?.amount ?? 0, subtotal);
  const total = subtotal - discountAmount;
  const matched = KNOWN_CUSTOMERS[customerPhone.replace(/\D/g, "")];
  const shortLines = lines.filter((line) => line.qty > findItem(items, line.sku).stock);

  const cash = num(cashReceived);
  const splitSum = num(splitCash) + num(splitPos);
  const posMissing = !terminal ? "Choose which POS terminal was used." : posRef.trim().length < 6 ? "Enter the reference from the POS slip (at least 6 characters)." : "";
  const payProblem =
    lines.length === 0
      ? "Add at least one item."
      : payMode === "cash" && cash < total
        ? "Enter the cash received (at least the total)."
        : payMode === "pos"
          ? posMissing
          : payMode === "split"
            ? splitSum !== total
              ? `Cash + POS must add up to ${formatNaira(total)} (${splitSum < total ? `${formatNaira(total - splitSum)} still to cover` : `${formatNaira(splitSum - total)} too much`}).`
              : num(splitPos) > 0
                ? posMissing
                : ""
            : "";

  function add(sku: string) {
    setLines((current) => {
      const existing = current.find((line) => line.sku === sku);
      if (existing) return current.map((line) => (line.sku === sku ? { ...line, qty: line.qty + 1 } : line));
      return [...current, { sku, qty: 1, price: findItem(items, sku).price }];
    });
  }

  function setQty(sku: string, qty: number) {
    setLines((current) => (qty <= 0 ? current.filter((line) => line.sku !== sku) : current.map((line) => (line.sku === sku ? { ...line, qty } : line))));
  }

  function reset() {
    setLines([]);
    setDiscount(null);
    setCustomerName("");
    setCustomerPhone("");
    setPayMode("cash");
    setCashReceived("");
    setTerminal("");
    setPosRef("");
    setSplitCash("");
    setSplitPos("");
    setDone(null);
  }

  function complete() {
    const pos = { method: "pos" as const, reference: posRef.trim(), terminal };
    const payments: Sale["payments"] =
      payMode === "cash"
        ? [{ method: "cash", amount: cash }]
        : payMode === "pos"
          ? [{ ...pos, amount: total }]
          : [
              ...(num(splitCash) > 0 ? [{ method: "cash" as const, amount: num(splitCash) }] : []),
              ...(num(splitPos) > 0 ? [{ ...pos, amount: num(splitPos) }] : []),
            ];
    const sale: Sale = {
      number: `ABV-S${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      // Stamped on the sample data's "today" (1 Dec 2026) so date filters line up.
      at: `2026-12-01T${new Date().toTimeString().slice(0, 8)}`,
      channel: "in_store",
      customer: matched ?? (customerName.trim() || "Walk-in customer"),
      lines,
      discount: discountAmount,
      discountReason: discount?.reason,
      delivery: 0,
      payments,
      staff: me.name,
    };
    recordSale(sale);
    setDone(sale);
    toast(`${lines.reduce((sum, line) => sum + line.qty, 0)} item(s) taken off stock.`, { tone: "success", title: "Sale recorded" });
    if (shortLines.length > 0) {
      toast(`${shortLines.length} item${shortLines.length > 1 ? "s were" : " was"} sold beyond the recorded stock and added to “Stock to review”.`, { tone: "warning", title: "Stock flagged" });
    }
  }

  const tab = (mode: PayMode, label: string) => (
    <button
      aria-pressed={payMode === mode}
      className={`min-h-11 flex-1 rounded-md text-sm font-semibold transition-colors ${payMode === mode ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
      onClick={() => setPayMode(mode)}
      type="button"
    >
      {label}
    </button>
  );

  if (!myShift) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
        <PageHeading eyebrow="Store sales" title="New store sale" description="Sales are recorded under the person whose till is open." />
        <OpenTillCard compact />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
      <PageHeading
        eyebrow="Store sales"
        title="New store sale"
        description={`Recorded under ${me.name}'s till (open since ${new Date(myShift.openedAt).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}). Stock comes off the moment the sale is completed.`}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card className="grid content-start gap-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" name="search" />
              <input
                aria-label="Search items"
                className="min-h-11 w-full rounded-md border border-border bg-surface pl-10 pr-4 text-sm focus:border-brand-copper focus:bg-white"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, colour, size or code"
                value={query}
              />
            </div>
            <Button onClick={() => setScanOpen(true)} variant="secondary">Scan</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {results.map((entry) => {
              const inSale = lines.find((line) => line.sku === entry.sku)?.qty ?? 0;
              return (
                <button
                  className={`relative grid gap-1 rounded-lg border bg-white p-3.5 text-left transition-colors hover:border-brand-copper/60 hover:bg-[#b85c28]/[0.03] ${inSale ? "border-brand-copper/60" : "border-border"}`}
                  key={entry.sku}
                  onClick={() => add(entry.sku)}
                  type="button"
                >
                  {inSale > 0 && <span className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-brand-copper text-xs font-bold text-white">{inSale}</span>}
                  <span className="text-xs text-muted">{categoryName(entry.category)}</span>
                  <span className="font-semibold text-foreground">{entry.product}</span>
                  <span className="text-sm text-muted">{entry.variant}</span>
                  <span className="mt-1 flex items-center justify-between">
                    <span className="font-semibold tabular-nums">{formatNaira(entry.price)}</span>
                    <span className={`text-xs font-semibold ${entry.stock === 0 ? "text-danger" : entry.stock <= 2 ? "text-amber-700" : "text-success"}`}>
                      {entry.stock} in stock
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="grid scroll-mt-24 content-start gap-4" id="this-sale">
          <Card className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">This sale</h2>
              {lines.length > 0 && (
                <button className="text-sm font-medium text-muted hover:text-danger" onClick={() => setLines([])} type="button">Clear</button>
              )}
            </div>
            {lines.length === 0 ? (
              <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted">Tap an item or scan its label to add it.</p>
            ) : (
              <ul className="grid gap-3">
                {lines.map((line) => {
                  const entry = findItem(items, line.sku);
                  const short = line.qty > entry.stock;
                  return (
                    <li className="grid gap-2 border-b border-border pb-3 last:border-0 last:pb-0" key={line.sku}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium leading-5">{entry.product}</p>
                          <p className="text-xs text-muted">{entry.variant} · {formatNaira(line.price)}</p>
                        </div>
                        <p className="font-semibold tabular-nums">{formatNaira(line.price * line.qty)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button aria-label="One less" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQty(line.sku, line.qty - 1)} type="button">−</button>
                        <span className="w-8 text-center font-semibold tabular-nums">{line.qty}</span>
                        <button aria-label="One more" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQty(line.sku, line.qty + 1)} type="button">+</button>
                        <span className="ml-auto text-xs text-muted">{Math.max(entry.stock - line.qty, 0)} left after sale</span>
                      </div>
                      {short && (
                        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                          The system shows {entry.stock} in stock. The sale will go through and this item is flagged for a stock recount.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="grid gap-1.5 border-t border-border pt-3 text-sm">
              <p className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{formatNaira(subtotal)}</span></p>
              {discount ? (
                <p className="flex justify-between gap-2">
                  <span className="text-muted">
                    Discount <span className="text-xs">({discount.reason})</span>{" "}
                    <button className="text-xs font-semibold text-brand-copper" onClick={() => setDiscount(null)} type="button">Remove</button>
                  </span>
                  <span className="tabular-nums">−{formatNaira(discountAmount)}</span>
                </p>
              ) : canDiscount ? (
                <button className="justify-self-start text-sm font-semibold text-brand-copper disabled:opacity-40" disabled={lines.length === 0} onClick={() => setDiscountOpen(true)} type="button">+ Add discount</button>
              ) : (
                <p className="text-xs text-muted">Discounts need the “give discounts” permission. Ask a manager.</p>
              )}
              <p className="flex justify-between text-lg font-semibold"><span>Total</span><span className="tabular-nums">{formatNaira(total)}</span></p>
            </div>
          </Card>

          <Card className="grid gap-3">
            <h2 className="text-lg font-semibold">Customer <span className="text-sm font-normal text-muted">(optional)</span></h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <Input id="cust-name" label="Name" onChange={(event) => setCustomerName(event.target.value)} placeholder="Walk-in customer" value={customerName} />
              <Input id="cust-phone" label="Phone" onChange={(event) => setCustomerPhone(event.target.value)} placeholder="Try 08031234567" value={customerPhone} />
            </div>
            {matched && (
              <p className="rounded-md bg-green-50 px-3 py-2 text-xs leading-5 text-green-800">
                Matches the online customer <strong>{matched}</strong>. This sale will show in their order history.
              </p>
            )}
          </Card>

          <Card className="grid gap-3">
            <h2 className="text-lg font-semibold">Payment</h2>
            <div className="flex rounded-lg border border-border bg-surface p-1">
              {tab("cash", "Cash")}
              {tab("pos", "POS")}
              {tab("split", "Cash + POS")}
            </div>
            {payMode === "cash" && (
              <>
                <Input id="cash-in" label="Cash received" onChange={(event) => setCashReceived(event.target.value)} type="number" value={cashReceived} />
                {cash >= total && total > 0 && (
                  <p className="flex justify-between rounded-md bg-surface px-3 py-2 text-sm"><span>Change to give</span><strong className="tabular-nums">{formatNaira(cash - total)}</strong></p>
                )}
              </>
            )}
            {payMode === "pos" && (
              <>
                <p className="text-sm text-muted">Charge <strong className="text-foreground">{formatNaira(total)}</strong> on the POS, then record it here.</p>
                <PosFields idPrefix="pos" onReference={setPosRef} onTerminal={setTerminal} reference={posRef} terminal={terminal} />
              </>
            )}
            {payMode === "split" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Input id="split-cash" label="Cash" onChange={(event) => setSplitCash(event.target.value)} type="number" value={splitCash} />
                  <Input id="split-pos" label="POS" onChange={(event) => setSplitPos(event.target.value)} type="number" value={splitPos} />
                </div>
                <button className="justify-self-start text-sm font-semibold text-brand-copper" onClick={() => setSplitPos(String(Math.max(total - num(splitCash), 0)))} type="button">
                  Put the rest on POS
                </button>
                {num(splitPos) > 0 && <PosFields idPrefix="split" onReference={setPosRef} onTerminal={setTerminal} reference={posRef} terminal={terminal} />}
              </>
            )}
            {payProblem && lines.length > 0 && <p className="text-sm text-danger">{payProblem}</p>}
            <Button disabled={Boolean(payProblem)} onClick={complete} variant="secondary">
              Complete sale · {formatNaira(total)}
            </Button>
          </Card>
        </div>
      </div>

      {lines.length > 0 && (
        <a className="fixed inset-x-3 bottom-3 z-30 flex min-h-14 items-center justify-between rounded-xl bg-foreground px-5 text-white shadow-xl xl:hidden" href="#this-sale">
          <span className="text-sm">
            {lines.reduce((sum, line) => sum + line.qty, 0)} item(s) · <strong className="tabular-nums">{formatNaira(total)}</strong>
          </span>
          <span className="text-sm font-semibold">View sale ↓</span>
        </a>
      )}

      <ScanModal
        items={items}
        onClose={() => setScanOpen(false)}
        onFound={(sku) => {
          add(sku);
          setScanOpen(false);
          const entry = findItem(items, sku);
          toast(`${entry.product} (${entry.variant}) added.`, { tone: "success", title: "Scanned" });
        }}
        open={scanOpen}
      />

      <Modal
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDiscountOpen(false)} variant="outline">Cancel</Button>
            <Button
              disabled={!num(discountDraft.amount) || !discountDraft.reason.trim()}
              onClick={() => {
                setDiscount({ amount: num(discountDraft.amount), reason: discountDraft.reason.trim() });
                setDiscountDraft({ amount: "", reason: "" });
                setDiscountOpen(false);
              }}
              variant="secondary"
            >
              Apply discount
            </Button>
          </div>
        }
        onClose={() => setDiscountOpen(false)}
        open={discountOpen}
        size="md"
        title="Add a discount"
        description="Shown on the receipt and in reports, with your name and the reason."
      >
        <div className="grid gap-4">
          <Input id="disc-amt" label="Amount off" onChange={(event) => setDiscountDraft((current) => ({ ...current, amount: event.target.value }))} required type="number" value={discountDraft.amount} />
          <Input id="disc-reason" label="Reason" onChange={(event) => setDiscountDraft((current) => ({ ...current, reason: event.target.value }))} placeholder="e.g. Loyal customer, slight mark on item" required value={discountDraft.reason} />
        </div>
      </Modal>

      <Modal
        description="Stock has been taken off and the sale is in Sales records."
        footer={
          <div className="flex justify-end">
            <Button onClick={reset} variant="secondary">Start a new sale</Button>
          </div>
        }
        onClose={reset}
        open={Boolean(done)}
        size="md"
        title="Sale completed"
      >
        {done && (
          <div className="grid gap-4">
            <Receipt sale={done} />
            <ReceiptActions sale={done} />
          </div>
        )}
      </Modal>
    </div>
  );
}
