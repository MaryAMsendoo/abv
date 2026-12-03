"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";
import {
  createStoreSale,
  fetchDiscountRules,
  fetchMyTill,
  fetchPosTerminals,
  findItemByCode,
  nairaToKobo,
  optionsText,
  searchSellableItems,
  type DiscountRules,
  type PosTerminal,
  type SellableItem,
  type StorePaymentInput,
  type StoreReceipt,
  type TillSummary,
} from "@/services/storeSalesApi";
import { naira, Receipt, ReceiptActions, timeOf } from "./StoreBits";
import { ScanModal } from "./ScanModal";
import { OpenTillCard } from "./TillPage";

type PayMode = "cash" | "pos" | "split";
type Line = { item: SellableItem; quantity: number };

/** A mouse/trackpad device (a computer), where a USB scanner types into the search box. */
function hasMouse(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
}

function newSaleKey(): string {
  return crypto.randomUUID();
}

/** POS terminal and its slip reference: both required, so every POS payment can be traced. */
function PosFields({
  terminals,
  terminal,
  reference,
  onTerminal,
  onReference,
}: {
  terminals: PosTerminal[];
  terminal: string;
  reference: string;
  onTerminal: (value: string) => void;
  onReference: (value: string) => void;
}) {
  return (
    <div className="grid gap-3 rounded-md border border-border bg-surface-subtle p-3">
      <Select id="pos-terminal" label="Which POS was used?" onChange={(event) => onTerminal(event.target.value)} required value={terminal}>
        <option value="">Choose the POS terminal</option>
        {terminals.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.name} · {entry.location}
          </option>
        ))}
      </Select>
      {terminals.length === 0 && <p className="text-xs text-danger">No POS terminal is set up. An admin adds them in Settings → POS terminals.</p>}
      <Input
        id="pos-ref"
        label="Reference on the POS slip"
        maxLength={40}
        onChange={(event) => onReference(event.target.value.toUpperCase())}
        placeholder="e.g. RRN or STAN, at least 6 characters"
        required
        value={reference}
      />
      <p className="text-xs text-muted">Needed to match this payment to the terminal&apos;s records when the till closes.</p>
    </div>
  );
}

export function SellPage() {
  const toast = useToast();
  const { account } = useAuth();
  const canDiscount = account?.permissions.includes("store_sales.discount") ?? false;

  const [till, setTill] = useState<TillSummary | null>(null);
  const [tillLoading, setTillLoading] = useState(true);
  const [tillError, setTillError] = useState("");
  const [terminals, setTerminals] = useState<PosTerminal[]>([]);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SellableItem[]>([]);
  const [searching, setSearching] = useState(false);
  // The item just scanned: shown alone, so no sibling colour/size is tapped by mistake.
  const [scanned, setScanned] = useState<SellableItem | null>(null);
  // Bumped after each sale so the stock shown is fresh.
  const [refresh, setRefresh] = useState(0);
  const searchBox = useRef<HTMLInputElement>(null);

  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState<{ amountKobo: number; reason: string } | null>(null);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountDraft, setDiscountDraft] = useState({ amount: "", reason: "" });
  const [rules, setRules] = useState<DiscountRules | null>(null);
  // A Super Admin approving a discount above the limit with their PIN.
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approver, setApprover] = useState("");
  const [approverPin, setApproverPin] = useState("");
  const [approvalError, setApprovalError] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [payMode, setPayMode] = useState<PayMode>("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [terminal, setTerminal] = useState("");
  const [posRef, setPosRef] = useState("");
  const [splitCash, setSplitCash] = useState("");
  const [splitPos, setSplitPos] = useState("");
  const [saleKey, setSaleKey] = useState(newSaleKey);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ receipt: StoreReceipt; phone: string } | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  useEffect(() => {
    if (!canDiscount) return;
    fetchDiscountRules()
      .then((loaded) => {
        setRules(loaded);
        if (loaded.approvers.length === 1) setApprover(loaded.approvers[0]!.userId);
      })
      .catch(() => setRules(null));
  }, [canDiscount]);

  // Ready for a USB scanner on a computer; phones and tablets keep the keyboard closed.
  useEffect(() => {
    if (till && !till.fromEarlierDay && hasMouse()) searchBox.current?.focus();
  }, [till]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMyTill(), fetchPosTerminals()])
      .then(([mine, list]) => {
        if (!active) return;
        setTill(mine);
        setTerminals(list.filter((entry) => entry.isActive));
      })
      .catch((error: unknown) => active && setTillError(error instanceof Error ? error.message : "Couldn't load your till."))
      .finally(() => active && setTillLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Search as staff type (a short pause first).
  useEffect(() => {
    if (!till) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setSearching(true);
      searchSellableItems(query.trim())
        .then((items) => active && setResults(items))
        .catch(() => active && setResults([]))
        .finally(() => active && setSearching(false));
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, till, refresh]);

  const subtotal = lines.reduce((sum, line) => sum + line.item.priceKobo * line.quantity, 0);
  const discountKobo = Math.min(discount?.amountKobo ?? 0, subtotal);
  const total = subtotal - discountKobo;
  const overLimit = Boolean(rules && !rules.noLimit && discountKobo > 0 && discountKobo * 100 > subtotal * rules.limitPercent);
  const cashKobo = nairaToKobo(cashReceived) ?? 0;
  const splitCashKobo = nairaToKobo(splitCash) ?? 0;
  const splitPosKobo = nairaToKobo(splitPos) ?? 0;
  const posMissing = !terminal
    ? "Choose which POS terminal was used."
    : posRef.trim().length < 6
      ? "Enter the reference from the POS slip (at least 6 characters)."
      : "";
  const payProblem =
    lines.length === 0
      ? "Add at least one item."
      : total === 0
        ? "The total can't be zero."
        : payMode === "cash" && cashKobo < total
          ? `Enter the cash received: at least ${naira(total)}.`
          : payMode === "pos"
            ? posMissing
            : payMode === "split"
              ? splitCashKobo + splitPosKobo !== total
                ? `Cash + POS must add up to ${naira(total)}.`
                : splitCashKobo === 0 || splitPosKobo === 0
                  ? "For one method only, choose Cash or POS above."
                  : posMissing
              : "";

  function add(item: SellableItem) {
    setLines((current) => {
      const existing = current.find((line) => line.item.variantId === item.variantId);
      if (existing) return current.map((line) => (line === existing ? { ...line, quantity: line.quantity + 1 } : line));
      return [...current, { item, quantity: 1 }];
    });
  }

  function setQuantity(variantId: string, quantity: number) {
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.item.variantId !== variantId)
        : current.map((line) => (line.item.variantId === variantId ? { ...line, quantity: Math.min(quantity, 999) } : line)),
    );
  }

  /** A scanner types the code and presses Enter: add that exact item. */
  async function scan(fromCamera?: string) {
    const code = (fromCamera ?? query).trim();
    if (!code) return;
    try {
      const item = await findItemByCode(code);
      add(item);
      setScanned(item);
      setQuery("");
      toast(`${item.productName}${Object.keys(item.options).length ? ` (${optionsText(item.options)})` : ""} added.`, { tone: "success", title: "Scanned" });
    } catch (error) {
      // Typed text that isn't a code: the search results below are still shown.
      if (fromCamera || !(error instanceof ApiError && error.status === 404)) {
        toast(error instanceof Error ? error.message : "Couldn't look up that code.", { tone: "error" });
      }
    } finally {
      // Back to the box for the next USB scan, on a computer only: on a phone or
      // tablet that would pop the keyboard up over the sale.
      if (!fromCamera && hasMouse()) searchBox.current?.focus();
    }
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
    setSaleKey(newSaleKey());
    setDone(null);
    setQuery("");
    setScanned(null);
    setRefresh((current) => current + 1);
  }

  async function complete(approval?: { approverId: string; pin: string }) {
    if (payProblem || submitting) return;
    if (!approval && overLimit) {
      setApprovalError("");
      setApprovalOpen(true);
      return;
    }
    const pos = { method: "pos" as const, terminalId: terminal, reference: posRef.trim() };
    const payments: StorePaymentInput[] =
      payMode === "cash"
        ? [{ method: "cash", amountKobo: total, tenderedKobo: cashKobo }]
        : payMode === "pos"
          ? [{ ...pos, amountKobo: total }]
          : [
              { method: "cash", amountKobo: splitCashKobo },
              { ...pos, amountKobo: splitPosKobo },
            ];
    const name = customerName.trim();
    const phone = customerPhone.trim();
    setSubmitting(true);
    try {
      const result = await createStoreSale({
        saleKey,
        lines: lines.map((line) => ({ variantId: line.item.variantId, quantity: line.quantity })),
        ...(discount && discountKobo > 0 ? { discount: { amountKobo: discountKobo, reason: discount.reason } } : {}),
        ...(approval && discountKobo > 0 ? { discountApproval: approval } : {}),
        ...(name || phone ? { customer: { ...(name ? { name } : {}), ...(phone ? { phone } : {}) } } : {}),
        payments,
      });
      setApprovalOpen(false);
      setApproverPin("");
      setDone({ receipt: result.receipt, phone });
      const units = lines.reduce((sum, line) => sum + line.quantity, 0);
      toast(result.repeated ? "This sale was already recorded; nothing was added twice." : `${units} item(s) taken off stock.`, {
        tone: "success",
        title: "Sale recorded",
      });
      if (result.flagged > 0) {
        toast(
          `${result.flagged} item${result.flagged > 1 ? "s were" : " was"} sold beyond the recorded stock and added to Stock → To review.`,
          { tone: "warning", title: "Stock flagged" },
        );
      }
    } catch (error) {
      setApproverPin("");
      if (error instanceof ApiError && (error.code === "DISCOUNT_APPROVAL_REQUIRED" || error.code?.startsWith("APPROVER_"))) {
        // Ask (again) for the Super Admin's PIN.
        setApprovalError(error.code === "DISCOUNT_APPROVAL_REQUIRED" ? "" : error.message);
        setApprovalOpen(true);
        return;
      }
      toast(error instanceof Error ? error.message : "The sale wasn't recorded. Try again.", { tone: "error", title: "Not recorded" });
      if (error instanceof ApiError && error.code === "TILL_NOT_OPEN") setTill(null);
    } finally {
      setSubmitting(false);
    }
  }

  const heading = (description: string) => <PageHeading description={description} eyebrow="Store sales" title="New sale" />;

  if (tillLoading) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
        {heading("Loading your till…")}
        <div aria-busy className="h-64 animate-pulse rounded-lg bg-border/60" />
      </div>
    );
  }
  if (tillError) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
        {heading("Sales are recorded under the person whose till is open.")}
        <EmptyState action={<Button onClick={() => window.location.reload()} variant="outline">Try again</Button>} description={tillError} title="Your till didn't load" />
      </div>
    );
  }
  if (!till) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
        {heading("Sales are recorded under the person whose till is open.")}
        <OpenTillCard compact onOpened={setTill} />
      </div>
    );
  }
  if (till.fromEarlierDay) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
        {heading("Sales are recorded under the person whose till is open.")}
        <EmptyState
          action={<Link className="font-semibold text-brand-copper" href="/admin/store/till">Go to Till →</Link>}
          description={`Your till from ${till.businessDay} is still open. Close it first, then open today's till.`}
          title="Close yesterday's till first"
        />
      </div>
    );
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

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width-wide)] gap-6">
      {heading(`Recorded under ${till.openedBy.name}'s till (open since ${timeOf(till.openedAt)}). Stock comes off the moment the sale is completed.`)}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card className="grid content-start gap-4">
          <div className="flex gap-2">
          <div className="relative flex-1">
            <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" name="search" />
            <input
              aria-label="Search items or scan a label"
              className="min-h-11 w-full rounded-md border border-border bg-surface pl-10 pr-4 text-sm focus:border-brand-copper focus:bg-white"
              onChange={(event) => {
                setQuery(event.target.value);
                setScanned(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void scan();
                }
              }}
              placeholder="Search by name, colour or size, or scan the label"
              ref={searchBox}
              value={query}
            />
          </div>
          <Button onClick={() => setScanOpen(true)} variant="secondary">Scan</Button>
          </div>
          <p className="-mt-2 text-xs text-muted">A USB barcode scanner works here, or tap Scan to use the camera. Our labels and linked supplier barcodes both work.</p>
          {scanned ? (
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-success">Added to the sale</p>
                <button className="text-xs font-semibold text-brand-copper" onClick={() => setScanned(null)} type="button">
                  Done
                </button>
              </div>
            </div>
          ) : !query.trim() ? (
            // Phones and tablets: no list until something is searched, so staff
            // can't tap the wrong colour or size by accident.
            <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted xl:hidden">Scan a label, or search by name, colour or size.</p>
          ) : null}
          {!scanned && results.length === 0 && (query.trim() || searching) ? (
            <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted">{searching ? "Searching…" : "Nothing matches that search."}</p>
          ) : (
            <div className={`gap-3 sm:grid-cols-2 2xl:grid-cols-3 ${scanned || query.trim() ? "grid" : "hidden xl:grid"}`}>
              {(scanned ? [scanned] : results).map((item) => {
                const inSale = lines.find((line) => line.item.variantId === item.variantId)?.quantity ?? 0;
                return (
                  <button
                    className={`relative grid gap-1 rounded-lg border bg-white p-3.5 text-left transition-colors hover:border-brand-copper/60 hover:bg-[#b85c28]/[0.03] ${inSale ? "border-brand-copper/60" : "border-border"}`}
                    key={item.variantId}
                    onClick={() => {
                      add(item);
                      // Picked: hide the other matches (and close the phone keyboard).
                      if (!scanned) {
                        setScanned(item);
                        setQuery("");
                        searchBox.current?.blur();
                      }
                    }}
                    type="button"
                  >
                    {inSale > 0 && (
                      <span className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-brand-copper text-xs font-bold text-white">{inSale}</span>
                    )}
                    <span className="pr-7 font-semibold text-foreground">{item.productName}</span>
                    <span className="text-sm text-muted">{optionsText(item.options) || item.sku}</span>
                    <span className="mt-1 flex items-center justify-between">
                      <span className="font-semibold tabular-nums">{naira(item.priceKobo)}</span>
                      <span className={`text-xs font-semibold ${item.available <= 0 ? "text-danger" : item.available <= 2 ? "text-[#70581c]" : "text-success"}`}>
                        {Math.max(item.available, 0)} in stock
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <div className="grid scroll-mt-24 content-start gap-4" id="this-sale">
          <Card className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">This sale</h2>
              {lines.length > 0 && (
                <button className="text-sm font-medium text-muted hover:text-danger" onClick={() => setLines([])} type="button">
                  Clear
                </button>
              )}
            </div>
            {lines.length === 0 ? (
              <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted">Tap an item or scan its label to add it.</p>
            ) : (
              <ul className="grid gap-3">
                {lines.map(({ item, quantity }) => {
                  const short = quantity > item.available;
                  return (
                    <li className="grid gap-2 border-b border-border pb-3 last:border-0 last:pb-0" key={item.variantId}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium leading-5">{item.productName}</p>
                          <p className="text-xs text-muted">{[optionsText(item.options), naira(item.priceKobo)].filter(Boolean).join(" · ")}</p>
                        </div>
                        <p className="font-semibold tabular-nums">{naira(item.priceKobo * quantity)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button aria-label="One less" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity - 1)} type="button">−</button>
                        <span className="w-8 text-center font-semibold tabular-nums">{quantity}</span>
                        <button aria-label="One more" className="grid size-8 place-items-center rounded-md border border-border hover:bg-surface" onClick={() => setQuantity(item.variantId, quantity + 1)} type="button">+</button>
                        <span className="ml-auto text-xs text-muted">{Math.max(item.available - quantity, 0)} left after sale</span>
                      </div>
                      {short && (
                        <p className="rounded-md bg-warning/10 px-3 py-2 text-xs leading-5 text-[#70581c]">
                          The system shows {Math.max(item.available, 0)} available. The sale will go through and this item is flagged for a stock recount.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="grid gap-1.5 border-t border-border pt-3 text-sm">
              <p className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{naira(subtotal)}</span></p>
              {discount ? (
                <p className="flex justify-between gap-2">
                  <span className="text-muted">
                    Discount <span className="text-xs">({discount.reason})</span>{" "}
                    <button className="text-xs font-semibold text-brand-copper" onClick={() => setDiscount(null)} type="button">Remove</button>
                  </span>
                  <span className="tabular-nums">−{naira(discountKobo)}</span>
                </p>
              ) : null}
              {discount && overLimit ? (
                <p className="text-xs font-medium text-warning">
                  More than {rules?.limitPercent}% off: a Super Admin approves with their PIN when you complete the sale.
                </p>
              ) : discount ? null : canDiscount ? (
                <button className="justify-self-start text-sm font-semibold text-brand-copper disabled:opacity-40" disabled={lines.length === 0} onClick={() => setDiscountOpen(true)} type="button">
                  + Add discount
                </button>
              ) : (
                <p className="text-xs text-muted">Discounts need the “Give in-store discounts” permission.</p>
              )}
              <p className="flex justify-between text-lg font-semibold"><span>Total</span><span className="tabular-nums">{naira(total)}</span></p>
            </div>
          </Card>

          <Card className="grid gap-3">
            <h2 className="text-lg font-semibold">Customer <span className="text-sm font-normal text-muted">(optional)</span></h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <Input id="cust-name" label="Name" maxLength={120} onChange={(event) => setCustomerName(event.target.value)} placeholder="Walk-in customer" value={customerName} />
              <Input id="cust-phone" inputMode="tel" label="Phone" maxLength={30} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="080…" value={customerPhone} />
            </div>
            <p className="text-xs text-muted">If the phone matches an online customer, this sale shows in their order history.</p>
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
                <Input id="cash-in" label="Cash received (naira)" onChange={(event) => setCashReceived(event.target.value)} step="any" type="number" value={cashReceived} />
                {total > 0 && (
                  <button className="justify-self-start text-sm font-semibold text-brand-copper" onClick={() => setCashReceived(String(total / 100))} type="button">
                    Exact amount ({naira(total)})
                  </button>
                )}
                {cashKobo >= total && total > 0 && (
                  <p className="flex justify-between rounded-md bg-surface px-3 py-2 text-sm">
                    <span>Change to give</span>
                    <strong className="tabular-nums">{naira(cashKobo - total)}</strong>
                  </p>
                )}
              </>
            )}
            {payMode === "pos" && (
              <>
                <p className="text-sm text-muted">Charge <strong className="text-foreground">{naira(total)}</strong> on the POS, then record it here.</p>
                <PosFields onReference={setPosRef} onTerminal={setTerminal} reference={posRef} terminal={terminal} terminals={terminals} />
              </>
            )}
            {payMode === "split" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Input id="split-cash" label="Cash (naira)" onChange={(event) => setSplitCash(event.target.value)} step="any" type="number" value={splitCash} />
                  <Input id="split-pos" label="POS (naira)" onChange={(event) => setSplitPos(event.target.value)} step="any" type="number" value={splitPos} />
                </div>
                <button
                  className="justify-self-start text-sm font-semibold text-brand-copper"
                  onClick={() => setSplitPos(String(Math.max(total - splitCashKobo, 0) / 100))}
                  type="button"
                >
                  Put the rest on POS
                </button>
                {splitPosKobo > 0 && <PosFields onReference={setPosRef} onTerminal={setTerminal} reference={posRef} terminal={terminal} terminals={terminals} />}
              </>
            )}
            {payProblem && lines.length > 0 && <p className="text-sm text-danger">{payProblem}</p>}
            <Button disabled={Boolean(payProblem) || submitting} onClick={() => void complete()} variant="secondary">
              {submitting ? "Recording…" : `Complete sale · ${naira(total)}`}
            </Button>
          </Card>
        </div>
      </div>


      <ScanModal continuous onClose={() => setScanOpen(false)} onDetected={(code) => void scan(code)} open={scanOpen} title="Scan items to sell" />

      <Modal
        description="Shown on the receipt and in reports, with your name and the reason."
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setDiscountOpen(false)} variant="outline">Cancel</Button>
            <Button
              disabled={!nairaToKobo(discountDraft.amount) || !discountDraft.reason.trim()}
              onClick={() => {
                setDiscount({ amountKobo: nairaToKobo(discountDraft.amount) ?? 0, reason: discountDraft.reason.trim() });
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
      >
        <div className="grid gap-4">
          {rules && !rules.noLimit && (
            <p className="rounded-md bg-surface px-3 py-2 text-xs text-muted">
              Up to {rules.limitPercent}% off ({naira(Math.floor((subtotal * rules.limitPercent) / 100))} on this sale) you can give yourself. More than that needs a Super Admin&apos;s PIN.
            </p>
          )}
          <Input id="disc-amt" label="Amount off (naira)" onChange={(event) => setDiscountDraft((current) => ({ ...current, amount: event.target.value }))} required step="any" type="number" value={discountDraft.amount} />
          <Input id="disc-reason" label="Reason" maxLength={200} onChange={(event) => setDiscountDraft((current) => ({ ...current, reason: event.target.value }))} placeholder="e.g. Loyal customer, slight mark on item" required value={discountDraft.reason} />
        </div>
      </Modal>

      <Modal
        description={`${naira(discountKobo)} off (${subtotal ? Math.round((discountKobo * 100) / subtotal) : 0}%) is above the ${rules?.limitPercent ?? 0}% limit. A Super Admin types their PIN on this screen to approve it.`}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => { setApprovalOpen(false); setApproverPin(""); }} variant="outline">Cancel</Button>
            <Button
              disabled={!approver || !/^\d{6}$/.test(approverPin) || submitting}
              onClick={() => void complete({ approverId: approver, pin: approverPin })}
              variant="secondary"
            >
              {submitting ? "Checking…" : "Approve and complete"}
            </Button>
          </div>
        }
        onClose={() => { setApprovalOpen(false); setApproverPin(""); }}
        open={approvalOpen}
        size="md"
        title="Super Admin approval"
      >
        <div className="grid gap-4">
          {rules && rules.approvers.length === 0 ? (
            <p className="text-sm text-danger">No Super Admin has a transaction PIN yet, so this discount can&apos;t be approved. Lower it, or ask the Super Admin to set a PIN in Security.</p>
          ) : (
            <>
              <Select id="approver" label="Super Admin approving" onChange={(event) => setApprover(event.target.value)} value={approver}>
                <option value="">Choose…</option>
                {rules?.approvers.map((person) => (
                  <option key={person.userId} value={person.userId}>{person.name}</option>
                ))}
              </Select>
              <Input
                autoComplete="off"
                id="approver-pin"
                inputMode="numeric"
                label="Their 6-digit transaction PIN"
                maxLength={6}
                onChange={(event) => setApproverPin(event.target.value.replace(/\D/g, ""))}
                type="password"
                value={approverPin}
              />
            </>
          )}
          {approvalError && <p className="text-sm text-danger" role="alert">{approvalError}</p>}
        </div>
      </Modal>

      <Modal
        description="Stock has been taken off and the sale is in your till."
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
            <Receipt receipt={done.receipt} />
            <ReceiptActions phone={done.phone} receipt={done.receipt} />
          </div>
        )}
      </Modal>
    </div>
  );
}
