// Sample data for the store-sales prototype. Nothing here talks to the
// backend; amounts are in naira.

export type Channel = "online" | "in_store";
export type PayMethod = "paystack" | "bank_transfer" | "cash" | "pos";

export type Item = {
  sku: string;
  product: string;
  variant: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  /** A barcode that came printed on the item from the supplier, once linked. */
  supplierBarcode?: string;
};

export const CATEGORIES = [
  { slug: "dresses", name: "Dresses" },
  { slug: "bags", name: "Bags" },
  { slug: "shoes", name: "Shoes" },
  { slug: "accessories", name: "Accessories" },
  { slug: "menswear", name: "Men's wear" },
] as const;

export const ITEMS: Item[] = [
  { sku: "ADA-WRAP-DRESS-RED-S", product: "Ada wrap dress", variant: "Red · S", category: "dresses", price: 28500, cost: 15000, stock: 4 },
  { sku: "ADA-WRAP-DRESS-RED-M", product: "Ada wrap dress", variant: "Red · M", category: "dresses", price: 28500, cost: 15000, stock: 1 },
  { sku: "ZURI-GOWN-BLACK-M", product: "Zuri evening gown", variant: "Black · M", category: "dresses", price: 64000, cost: 38000, stock: 2 },
  { sku: "LUNA-TOTE-TAN", product: "Luna leather tote", variant: "Tan", category: "bags", price: 45000, cost: 26000, stock: 6, supplierBarcode: "6151100023456" },
  { sku: "MINI-CLUTCH-GOLD", product: "Mini clutch", variant: "Gold", category: "bags", price: 18000, cost: 9500, stock: 0 },
  { sku: "KEMI-HEELS-NUDE-38", product: "Kemi block heels", variant: "Nude · 38", category: "shoes", price: 32000, cost: 17500, stock: 3, supplierBarcode: "6009876543210" },
  { sku: "KEMI-HEELS-NUDE-40", product: "Kemi block heels", variant: "Nude · 40", category: "shoes", price: 32000, cost: 17500, stock: 5, supplierBarcode: "6009876543227" },
  { sku: "PEARL-EARRINGS", product: "Pearl earring set", variant: "One size", category: "accessories", price: 9500, cost: 3800, stock: 14 },
  { sku: "CLASSIC-SUNGLASSES-TORT", product: "Classic sunglasses", variant: "Tortoise", category: "accessories", price: 12000, cost: 5200, stock: 8 },
  { sku: "AGBADA-NAVY-L", product: "Agbada three-piece", variant: "Navy · L", category: "menswear", price: 85000, cost: 52000, stock: 2 },
  { sku: "LINEN-SHIRT-WHITE-M", product: "Linen shirt", variant: "White · M", category: "menswear", price: 16500, cost: 8200, stock: 9 },
];

/** A POS terminal, added and edited by admins in Settings → POS terminals. */
export type Terminal = {
  id: string;
  name: string;
  location: string;
  provider: string;
  terminalId: string;
  /** The bank account the terminal pays into, to match settlements. */
  settlesTo: string;
  active: boolean;
};

export const POS_TERMINALS: Terminal[] = [
  { id: "pos-1", name: "POS 1", location: "Front counter", provider: "Bank POS", terminalId: "2033KD91", settlesTo: "Business account ••4821", active: true },
  { id: "pos-2", name: "POS 2", location: "Shoe section", provider: "Bank POS", terminalId: "2033KF07", settlesTo: "Business account ••4821", active: true },
  { id: "pos-3", name: "POS 3", location: "Manager's desk", provider: "Agency POS", terminalId: "AP-55190", settlesTo: "Savings account ••0937", active: true },
];

export function terminalLabel(terminal?: Terminal) {
  return terminal ? `${terminal.name} · ${terminal.location}` : "POS";
}

export type Role = "super_admin" | "sub_admin" | "staff";

/** Sample people, to see each role's view. */
export const PEOPLE: Array<{ id: string; name: string; role: Role; roleLabel: string }> = [
  { id: "grace", name: "Grace Eze", role: "super_admin", roleLabel: "Super Admin" },
  { id: "blessing", name: "Blessing Okafor", role: "sub_admin", roleLabel: "Admin · Store manager" },
  { id: "samuel", name: "Samuel Ade", role: "staff", roleLabel: "Sales staff" },
];

export const STAFF = { name: "Blessing Okafor", role: "Store manager" };

/** A phone number that matches an online account, to show linking. */
export const KNOWN_CUSTOMERS: Record<string, string> = {
  "08031234567": "Ada Obi",
  "08099887766": "Tunde Bakare",
};

export type SaleLine = { sku: string; qty: number; price: number };
export type Payment = { method: PayMethod; amount: number; reference?: string; terminal?: string };

export type Sale = {
  number: string;
  at: string;
  channel: Channel;
  customer: string;
  lines: SaleLine[];
  discount: number;
  discountReason?: string;
  delivery: number;
  payments: Payment[];
  staff?: string;
  stockFlag?: boolean;
};

export function saleSubtotal(sale: Pick<Sale, "lines">) {
  return sale.lines.reduce((sum, line) => sum + line.price * line.qty, 0);
}
export function saleTotal(sale: Sale) {
  return saleSubtotal(sale) - sale.discount + sale.delivery;
}

export function findItem(items: Item[], sku: string): Item {
  return items.find((entry) => entry.sku === sku) ?? ITEMS.find((entry) => entry.sku === sku)!;
}
/** Looks up the starting sample data (names and prices don't change). */
export function item(sku: string): Item {
  return findItem(ITEMS, sku);
}

export const SALES: Sale[] = [
  { number: "ABV-S7K2Q9", at: "2026-12-01T16:42:00", channel: "in_store", customer: "Walk-in customer", lines: [{ sku: "PEARL-EARRINGS", qty: 2, price: 9500 }], discount: 0, delivery: 0, payments: [{ method: "cash", amount: 19000 }], staff: "Blessing Okafor" },
  { number: "ABV-S7K2P4", at: "2026-12-01T15:10:00", channel: "in_store", customer: "Ada Obi", lines: [{ sku: "ADA-WRAP-DRESS-RED-M", qty: 2, price: 28500 }], discount: 2000, discountReason: "Loyal customer", delivery: 0, payments: [{ method: "cash", amount: 20000 }, { method: "pos", amount: 35000, reference: "004215", terminal: "pos-1" }], staff: "Blessing Okafor", stockFlag: true },
  { number: "ABV-MX81QD", at: "2026-12-01T13:55:00", channel: "online", customer: "Chioma Eze", lines: [{ sku: "LUNA-TOTE-TAN", qty: 1, price: 45000 }], discount: 0, delivery: 3500, payments: [{ method: "paystack", amount: 48500, reference: "T629104837" }] },
  { number: "ABV-S7K2M1", at: "2026-12-01T12:20:00", channel: "in_store", customer: "Walk-in customer", lines: [{ sku: "KEMI-HEELS-NUDE-38", qty: 1, price: 32000 }, { sku: "CLASSIC-SUNGLASSES-TORT", qty: 1, price: 12000 }], discount: 0, delivery: 0, payments: [{ method: "pos", amount: 44000, reference: "118392", terminal: "pos-2" }], staff: "Samuel Ade" },
  { number: "ABV-MX7ZTR", at: "2026-12-01T10:05:00", channel: "online", customer: "Tunde Bakare", lines: [{ sku: "AGBADA-NAVY-L", qty: 1, price: 85000 }], discount: 0, delivery: 4500, payments: [{ method: "bank_transfer", amount: 89500, reference: "Approved by Grace E." }] },
  { number: "ABV-S7JZX3", at: "2026-11-30T17:30:00", channel: "in_store", customer: "Walk-in customer", lines: [{ sku: "LINEN-SHIRT-WHITE-M", qty: 2, price: 16500 }], discount: 0, delivery: 0, payments: [{ method: "cash", amount: 33000 }], staff: "Samuel Ade" },
  { number: "ABV-MX6VQ2", at: "2026-11-30T14:12:00", channel: "online", customer: "Ngozi Umeh", lines: [{ sku: "ZURI-GOWN-BLACK-M", qty: 1, price: 64000 }], discount: 6400, discountReason: "Coupon WELCOME10", delivery: 3500, payments: [{ method: "paystack", amount: 61100, reference: "T628774120" }] },
  { number: "ABV-S7JY88", at: "2026-11-30T11:48:00", channel: "in_store", customer: "Funke Ade", lines: [{ sku: "MINI-CLUTCH-GOLD", qty: 1, price: 18000 }], discount: 0, delivery: 0, payments: [{ method: "pos", amount: 18000, reference: "093311", terminal: "pos-3" }], staff: "Blessing Okafor", stockFlag: true },
];

export const PAY_LABEL: Record<PayMethod, string> = {
  paystack: "Paystack",
  bank_transfer: "Bank transfer",
  cash: "Cash",
  pos: "POS",
};

/** A till session: opened by one person, every in-store sale is recorded under it, then closed with a count. */
export type Shift = {
  id: string;
  staff: string;
  openedAt: string;
  float: number;
  closedAt?: string;
  sales: string[];
  expectedCash?: number;
  countedCash?: number;
  expectedPos?: number;
  countedPos?: number;
  note?: string;
};

export const CLOSED_SHIFTS: Shift[] = [
  { id: "s3", staff: "Samuel Ade", openedAt: "2026-11-30T09:02:00", closedAt: "2026-11-30T18:10:00", float: 10000, sales: ["ABV-S7JZX3"], expectedCash: 43000, countedCash: 43000, expectedPos: 0, countedPos: 0 },
  { id: "s2", staff: "Blessing Okafor", openedAt: "2026-11-30T09:00:00", closedAt: "2026-11-30T18:05:00", float: 5000, sales: ["ABV-S7JY88"], expectedCash: 5000, countedCash: 5000, expectedPos: 18000, countedPos: 18000 },
  { id: "s1", staff: "Samuel Ade", openedAt: "2026-11-29T09:05:00", closedAt: "2026-11-29T18:02:00", float: 10000, sales: [], expectedCash: 81500, countedCash: 80500, expectedPos: 52000, countedPos: 52000, note: "NGN 1,000 given as change twice by mistake" },
];

export type StockFlag = {
  id: string;
  sku: string;
  sale: string;
  at: string;
  systemHad: number;
  sold: number;
  by: string;
  status: "to_review" | "resolved";
  resolution?: string;
};

export const STOCK_FLAGS: StockFlag[] = [
  { id: "f1", sku: "ADA-WRAP-DRESS-RED-M", sale: "ABV-S7K2P4", at: "2026-12-01T15:10:00", systemHad: 1, sold: 2, by: "Blessing Okafor", status: "to_review" },
  { id: "f2", sku: "MINI-CLUTCH-GOLD", sale: "ABV-S7JY88", at: "2026-11-30T11:48:00", systemHad: 0, sold: 1, by: "Blessing Okafor", status: "to_review" },
  { id: "f3", sku: "KEMI-HEELS-NUDE-40", sale: "ABV-S7HQ21", at: "2026-11-26T13:02:00", systemHad: 0, sold: 1, by: "Samuel Ade", status: "resolved", resolution: "Recounted: 6 on the shelf" },
];

/** Category report figures for "last 30 days" and the 30 days before. */
export type CategoryStats = {
  slug: string;
  sales: number;
  previousSales: number;
  units: number;
  cost: number;
  online: number;
  inStore: number;
  stockUnits: number;
  stockValueAtCost: number;
  weekly: Array<{ week: string; online: number; inStore: number }>;
  top: Array<{ sku: string; units: number; sales: number }>;
  slow: Array<{ sku: string; daysSinceSale: number; stock: number }>;
};

const WEEKS = ["3 Nov", "10 Nov", "17 Nov", "24 Nov"];
function weekly(online: number[], inStore: number[]) {
  return WEEKS.map((week, index) => ({ week, online: online[index]!, inStore: inStore[index]! }));
}

export const CATEGORY_STATS: CategoryStats[] = [
  { slug: "dresses", sales: 1_245_000, previousSales: 1_020_000, units: 38, cost: 690_000, online: 812_000, inStore: 433_000, stockUnits: 7, stockValueAtCost: 121_000, weekly: weekly([180_000, 210_000, 190_000, 232_000], [95_000, 120_000, 88_000, 130_000]), top: [{ sku: "ADA-WRAP-DRESS-RED-M", units: 21, sales: 598_500 }, { sku: "ZURI-GOWN-BLACK-M", units: 9, sales: 576_000 }], slow: [{ sku: "ADA-WRAP-DRESS-RED-S", daysSinceSale: 24, stock: 4 }] },
  { slug: "bags", sales: 892_000, previousSales: 940_000, units: 26, cost: 501_000, online: 610_000, inStore: 282_000, stockUnits: 6, stockValueAtCost: 156_000, weekly: weekly([160_000, 140_000, 170_000, 140_000], [60_000, 80_000, 72_000, 70_000]), top: [{ sku: "LUNA-TOTE-TAN", units: 15, sales: 675_000 }, { sku: "MINI-CLUTCH-GOLD", units: 12, sales: 216_000 }], slow: [] },
  { slug: "shoes", sales: 704_000, previousSales: 512_000, units: 22, cost: 385_000, online: 320_000, inStore: 384_000, stockUnits: 8, stockValueAtCost: 140_000, weekly: weekly([70_000, 90_000, 72_000, 88_000], [80_000, 96_000, 100_000, 108_000]), top: [{ sku: "KEMI-HEELS-NUDE-38", units: 12, sales: 384_000 }, { sku: "KEMI-HEELS-NUDE-40", units: 10, sales: 320_000 }], slow: [] },
  { slug: "accessories", sales: 418_500, previousSales: 455_000, units: 41, cost: 176_000, online: 151_000, inStore: 267_500, stockUnits: 22, stockValueAtCost: 94_800, weekly: weekly([40_000, 36_000, 38_000, 37_000], [62_000, 70_000, 66_500, 69_000]), top: [{ sku: "PEARL-EARRINGS", units: 27, sales: 256_500 }, { sku: "CLASSIC-SUNGLASSES-TORT", units: 14, sales: 168_000 }], slow: [{ sku: "CLASSIC-SUNGLASSES-TORT", daysSinceSale: 9, stock: 8 }] },
  { slug: "menswear", sales: 597_000, previousSales: 610_000, units: 14, cost: 362_000, online: 402_000, inStore: 195_000, stockUnits: 11, stockValueAtCost: 177_800, weekly: weekly([110_000, 90_000, 102_000, 100_000], [45_000, 50_000, 48_000, 52_000]), top: [{ sku: "AGBADA-NAVY-L", units: 5, sales: 425_000 }, { sku: "LINEN-SHIRT-WHITE-M", units: 9, sales: 148_500 }], slow: [{ sku: "AGBADA-NAVY-L", daysSinceSale: 31, stock: 2 }] },
];

export function categoryName(slug: string) {
  return CATEGORIES.find((category) => category.slug === slug)?.name ?? slug;
}

export function pctChange(now: number, before: number) {
  if (before === 0) return 0;
  return ((now - before) / before) * 100;
}
