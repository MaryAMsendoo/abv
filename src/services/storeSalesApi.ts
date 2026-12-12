// storeSalesApi.ts — selling in the shop: POS terminals, tills, store
// sales, stock flags, supplier barcodes and cost prices (backend migration
// 038). Every amount is whole kobo (₦1 = 100 kobo).
import { api } from "@/lib/api";

export type PosTerminal = {
  id: string;
  name: string;
  location: string;
  terminalCode: string;
  provider: string | null;
  settlesTo: string | null;
  isActive: boolean;
  updatedAt: string;
};

export type PosTerminalInput = {
  name: string;
  location: string;
  terminalCode: string;
  provider: string | null;
  settlesTo: string | null;
  isActive: boolean;
};

export type TillPosPayment = {
  id: string;
  orderNumber: string;
  terminalId: string;
  terminalName: string;
  terminalLocation: string;
  reference: string;
  amountKobo: number;
  confirmed: boolean;
};

export type TillSale = {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  totalKobo: number;
  payments: Array<{ method: "cash" | "pos"; amountKobo: number; terminalName: string | null }>;
};

export type TillSummary = {
  id: string;
  openedBy: { userId: string; name: string };
  businessDay: string;
  /** Opened on an earlier day and still not closed: it must be closed first. */
  fromEarlierDay: boolean;
  openedAt: string;
  openingFloatKobo: number;
  closedAt: string | null;
  sales: TillSale[];
  cashSalesKobo: number;
  expectedCashKobo: number;
  posPayments: TillPosPayment[];
  posRecordedKobo: number;
  counted: null | { cashKobo: number; posConfirmedKobo: number; note: string | null };
  /** The Super Admin's acceptance of a till that didn't balance. */
  review: null | { by: string; at: string; note: string | null };
};

export type TerminalDay = {
  terminalId: string;
  name: string;
  location: string;
  isActive: boolean;
  recordedKobo: number;
  payments: number;
  check: null | { slipTotalKobo: number; recordedKobo: number; note: string | null; checkedBy: string; checkedAt: string };
};

export type SellableItem = {
  variantId: string;
  productId: string;
  productName: string;
  options: Record<string, string>;
  sku: string;
  supplierBarcode: string | null;
  priceKobo: number;
  available: number;
  imageUrl: string | null;
};

export type StorePaymentInput =
  | { method: "cash"; amountKobo: number; tenderedKobo?: number }
  | { method: "pos"; amountKobo: number; terminalId: string; reference: string };

export type StoreSaleInput = {
  saleKey: string;
  lines: Array<{ variantId: string; quantity: number }>;
  discount?: { amountKobo: number; reason: string };
  /** A Super Admin's PIN, typed on the till, for a discount above the limit. */
  discountApproval?: { approverId: string; pin: string };
  customer?: { name?: string; phone?: string };
  payments: StorePaymentInput[];
};

export type StoreReceipt = {
  store: { name: string; address: string; phone: string };
  orderId: string;
  orderNumber: string;
  createdAt: string;
  servedBy: string;
  customerName: string;
  lines: Array<{ productName: string; options: Record<string, string>; quantity: number; unitPriceKobo: number; lineTotalKobo: number }>;
  subtotalKobo: number;
  discountKobo: number;
  discountReason: string | null;
  totalKobo: number;
  payments: Array<{
    method: "cash" | "pos";
    amountKobo: number;
    tenderedKobo: number | null;
    terminal: string | null;
    reference: string | null;
  }>;
};

export type StoreSaleResult = {
  orderId: string;
  orderNumber: string;
  /** Items sold beyond the recorded stock, now waiting for a recount. */
  flagged: number;
  /** This sale was already recorded (the same saleKey was sent twice). */
  repeated: boolean;
  receipt: StoreReceipt;
};

export type StockFlag = {
  id: string;
  orderId: string;
  orderNumber: string;
  variantId: string;
  productName: string;
  options: Record<string, string>;
  sku: string;
  availableBefore: number;
  quantitySold: number;
  flaggedBy: string;
  createdAt: string;
  resolved: null | { by: string; at: string; countedOnHand: number };
};

export type ProductCosts = {
  productId: string;
  costPriceKobo: number | null;
  variants: Array<{ variantId: string; sku: string; options: Record<string, string>; costOverrideKobo: number | null }>;
};

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

/** "Brown · 39" from { Colour: "Brown", Size: "39" }. */
export function optionsText(options: Record<string, string>): string {
  return Object.values(options).join(" · ");
}

/** Naira typed by staff ("1,500.50") to kobo; null when it isn't a number. */
export function nairaToKobo(text: string): number | null {
  const cleaned = text.replace(/,/g, "").trim();
  if (cleaned === "") return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
}

/** The Lagos calendar day (the shop's business day) as YYYY-MM-DD. */
export function lagosToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

// POS terminals
export async function fetchPosTerminals(): Promise<PosTerminal[]> {
  return (await api<{ data: PosTerminal[] }>("/admin/pos-terminals")).data;
}
export async function savePosTerminal(input: PosTerminalInput, id?: string): Promise<PosTerminal> {
  const path = id ? `/admin/pos-terminals/${encodeURIComponent(id)}` : "/admin/pos-terminals";
  return (await api<{ data: PosTerminal }>(path, json(id ? "PUT" : "POST", input))).data;
}

// Tills
export async function fetchMyTill(): Promise<TillSummary | null> {
  return (await api<{ data: TillSummary | null }>("/admin/till")).data;
}
/** Opens my till with an empty drawer (the float is always 0). */
export async function openMyTill(): Promise<TillSummary> {
  return (await api<{ data: TillSummary }>("/admin/till/open", json("POST", {}))).data;
}
export async function closeMyTill(input: { countedCashKobo: number; confirmedPaymentIds: string[]; note?: string }): Promise<TillSummary> {
  return (await api<{ data: TillSummary }>("/admin/till/close", json("POST", input))).data;
}
export async function fetchTills(day: string): Promise<TillSummary[]> {
  return (await api<{ data: TillSummary[] }>(`/admin/tills?day=${encodeURIComponent(day)}`)).data;
}
export async function fetchTerminalDay(day: string): Promise<TerminalDay[]> {
  return (await api<{ data: TerminalDay[] }>(`/admin/pos-checks?day=${encodeURIComponent(day)}`)).data;
}
export async function recordTerminalCheck(terminalId: string, input: { day: string; slipTotalKobo: number; note?: string }) {
  return (await api<{ data: unknown }>(`/admin/pos-checks/${encodeURIComponent(terminalId)}`, json("PUT", input))).data;
}

// Selling
export async function searchSellableItems(query: string): Promise<SellableItem[]> {
  return (await api<{ data: SellableItem[] }>(`/admin/store-sales/items?q=${encodeURIComponent(query)}`)).data;
}
export async function findItemByCode(code: string): Promise<SellableItem> {
  return (await api<{ data: SellableItem }>(`/admin/store-sales/items/by-code/${encodeURIComponent(code)}`)).data;
}
export async function createStoreSale(input: StoreSaleInput): Promise<StoreSaleResult> {
  return (await api<{ data: StoreSaleResult }>("/admin/store-sales", json("POST", input))).data;
}
export async function fetchStoreReceipt(orderId: string): Promise<StoreReceipt> {
  return (await api<{ data: StoreReceipt }>(`/admin/store-sales/${encodeURIComponent(orderId)}/receipt`)).data;
}

// Stock checks and supplier barcodes
export async function fetchStockFlags(status: "open" | "resolved" | "all" = "open"): Promise<StockFlag[]> {
  return (await api<{ data: StockFlag[] }>(`/admin/stock-flags?status=${status}`)).data;
}
/** Saves a recount. A lower count waits for the Super Admin (`waitingApproval`). */
export async function resolveStockFlag(flagId: string, countedOnHand: number): Promise<{ waitingApproval: boolean }> {
  return (await api<{ data: { waitingApproval: boolean } }>(`/admin/stock-flags/${encodeURIComponent(flagId)}/resolve`, json("POST", { countedOnHand }))).data;
}
export async function setSupplierBarcode(variantId: string, barcode: string | null): Promise<void> {
  await api<void>(`/admin/variants/${encodeURIComponent(variantId)}/supplier-barcode`, json("PUT", { barcode }));
}

// Cost prices (Super Admin only)
export async function fetchProductCosts(productId: string): Promise<ProductCosts> {
  return (await api<{ data: ProductCosts }>(`/admin/products/${encodeURIComponent(productId)}/costs`)).data;
}
export async function saveProductCosts(
  productId: string,
  input: { costPriceKobo: number | null; variants: Array<{ variantId: string; costOverrideKobo: number | null }> },
): Promise<ProductCosts> {
  return (await api<{ data: ProductCosts }>(`/admin/products/${encodeURIComponent(productId)}/costs`, json("PUT", input))).data;
}

// Stage 4: emailed receipts, receiving stock, labels.
export async function emailReceipt(orderId: string, email: string): Promise<{ queued: boolean }> {
  return (await api<{ data: { queued: boolean } }>(`/admin/store-sales/${encodeURIComponent(orderId)}/receipt/email`, json("POST", { email }))).data;
}

export async function receiveStock(input: { lines: Array<{ variantId: string; quantity: number; costKobo?: number }>; note: string }): Promise<{ items: number; units: number; costsUpdated: number }> {
  return (await api<{ data: { items: number; units: number; costsUpdated: number } }>("/admin/inventory/receive", json("POST", input))).data;
}

/** A link to the labels PDF (opened in a new tab to print). */
export function labelsPdfUrl(items: Array<{ variantId: string; copies: number }>, layout: "sheet" | "roll"): string {
  const list = items.filter((item) => item.copies > 0).map((item) => `${item.variantId}:${item.copies}`).join(",");
  return `/api/v1/admin/labels.pdf?${new URLSearchParams({ items: list, layout })}`;
}

// Checks against theft (backend migration 040)
export type DiscountRules = { limitPercent: number; noLimit: boolean; approvers: Array<{ userId: string; name: string }> };
export async function fetchDiscountRules(): Promise<DiscountRules> {
  return (await api<{ data: DiscountRules }>("/admin/store-sales/discount-rules")).data;
}

export type TillToReview = {
  id: string;
  openedBy: string;
  businessDay: string;
  closedAt: string;
  cashDifferenceKobo: number;
  posDifferenceKobo: number;
  note: string | null;
  shortagesIn30Days: number;
};
export async function fetchTillsToReview(): Promise<TillToReview[]> {
  return (await api<{ data: TillToReview[] }>("/admin/tills/to-review")).data;
}
export async function reviewTill(tillId: string, note: string): Promise<void> {
  await api<void>(`/admin/tills/${encodeURIComponent(tillId)}/review`, json("POST", note.trim() ? { note: note.trim() } : {}));
}

export type StockRequest = {
  id: string;
  variantId: string;
  productName: string;
  options: Record<string, string>;
  sku: string;
  source: "correction" | "product" | "recount" | "count";
  onHandBefore: number;
  delta: number;
  onHandNow: number;
  reason: string;
  requestedBy: string;
  requestedById: string;
  requestedAt: string;
  status: "pending" | "approved" | "rejected";
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
};
export async function fetchStockRequests(status: "pending" | "decided" | "all" = "pending"): Promise<StockRequest[]> {
  return (await api<{ data: StockRequest[] }>(`/admin/stock-requests?status=${status}`)).data;
}
export async function decideStockRequest(requestId: string, approve: boolean, note: string): Promise<{ status: string; onHandNow: number }> {
  return (
    await api<{ data: { status: string; onHandNow: number } }>(
      `/admin/stock-requests/${encodeURIComponent(requestId)}/decision`,
      json("POST", note.trim() ? { approve, note: note.trim() } : { approve }),
    )
  ).data;
}

export type StockCheckRow = {
  variantId: string;
  productName: string;
  categoryName: string;
  options: Record<string, string>;
  sku: string;
  startOnHand: number;
  added: number;
  soldInStore: number;
  soldOnline: number;
  removed: number;
  /** What should be on the shelf now (stock minus units out for delivery). */
  expectedNow: number;
  /** Units in online orders marked "On its way": still in stock until delivered. */
  outForDelivery: number;
  heldForOrders: number;
  pendingReduction: number;
  lastCount: null | { at: string; by: string; expected: number; counted: number };
};
export type StockCheck = {
  since: string;
  rows: StockCheckRow[];
  totals: { items: number; startOnHand: number; added: number; sold: number; removed: number; outForDelivery: number; expectedNow: number };
  recentCounts: Array<{ id: string; at: string; by: string; items: number; shortItems: number; shortUnits: number; overUnits: number; note: string | null }>;
};
export async function fetchStockCheck(since: string, q = ""): Promise<StockCheck> {
  const query = new URLSearchParams({ since, ...(q.trim() ? { q: q.trim() } : {}) });
  return (await api<{ data: StockCheck }>(`/admin/stock-check?${query}`)).data;
}
export type StockCountResult = { countId: string; items: number; shortItems: number; shortUnits: number; overUnits: number; waitingApproval: number };
export async function saveStockCount(lines: Array<{ variantId: string; counted: number }>, note: string): Promise<StockCountResult> {
  return (await api<{ data: StockCountResult }>("/admin/stock-counts", json("POST", note.trim() ? { lines, note: note.trim() } : { lines }))).data;
}

// Products still without a cost price (Super Admin only)
export type ProductMissingCost = {
  productId: string;
  name: string;
  slug: string;
  categoryName: string;
  publicationState: string;
  priceKobo: number;
  imageUrl: string | null;
  variantsWithoutCost: number;
  onHand: number;
  soldWithoutCost30Days: number;
};
export async function fetchProductsMissingCost(): Promise<ProductMissingCost[]> {
  return (await api<{ data: ProductMissingCost[] }>("/admin/cost-prices/missing")).data;
}
