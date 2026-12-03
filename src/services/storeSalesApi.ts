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
export async function openMyTill(openingFloatKobo: number): Promise<TillSummary> {
  return (await api<{ data: TillSummary }>("/admin/till/open", json("POST", { openingFloatKobo }))).data;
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
export async function resolveStockFlag(flagId: string, countedOnHand: number): Promise<void> {
  await api<void>(`/admin/stock-flags/${encodeURIComponent(flagId)}/resolve`, json("POST", { countedOnHand }));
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

export async function receiveStock(input: { lines: Array<{ variantId: string; quantity: number }>; note: string }): Promise<{ items: number; units: number }> {
  return (await api<{ data: { items: number; units: number } }>("/admin/inventory/receive", json("POST", input))).data;
}

/** A link to the labels PDF (opened in a new tab to print). */
export function labelsPdfUrl(items: Array<{ variantId: string; copies: number }>, layout: "sheet" | "roll"): string {
  const list = items.filter((item) => item.copies > 0).map((item) => `${item.variantId}:${item.copies}`).join(",");
  return `/api/v1/admin/labels.pdf?${new URLSearchParams({ items: list, layout })}`;
}
