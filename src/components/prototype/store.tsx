"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { ITEMS, SALES, STAFF, STOCK_FLAGS, type Item, type Sale, type StockFlag } from "./data";

/** A line in an item's stock history, as the Stock page shows it. */
export type Movement = { id: string; sku: string; at: string; type: string; change: number; by: string; note: string };

type Store = {
  items: Item[];
  sales: Sale[];
  flags: StockFlag[];
  movements: Movement[];
  recordSale: (sale: Sale) => void;
  setStock: (sku: string, onHand: number, note: string, type?: string) => void;
  receive: (sku: string, units: number) => void;
  linkBarcode: (sku: string, barcode: string) => void;
  resolveFlag: (id: string, counted: number) => void;
};

const StoreContext = createContext<Store | null>(null);

let nextId = 1;
const id = () => `m${nextId++}`;

/**
 * The prototype's pretend database, shared by every screen while the page is
 * open: a sale takes stock off, shows in Sales records and, if it sold more
 * than the system had, adds a "Stock to review" entry. Refreshing resets it.
 */
export function PrototypeStoreProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>(ITEMS);
  const [sales, setSales] = useState<Sale[]>(SALES);
  const [flags, setFlags] = useState<StockFlag[]>(STOCK_FLAGS);
  const [movements, setMovements] = useState<Movement[]>([]);

  const log = useCallback((entries: Movement[]) => setMovements((current) => [...entries, ...current]), []);

  const recordSale = useCallback(
    (sale: Sale) => {
      setItems((current) =>
        current.map((entry) => {
          const line = sale.lines.find((saleLine) => saleLine.sku === entry.sku);
          // Never below zero on screen; a shortfall becomes a flag to recount.
          return line ? { ...entry, stock: Math.max(entry.stock - line.qty, 0) } : entry;
        }),
      );
      const newFlags: StockFlag[] = [];
      for (const line of sale.lines) {
        const had = items.find((entry) => entry.sku === line.sku)?.stock ?? 0;
        if (line.qty > had) {
          newFlags.push({ id: id(), sku: line.sku, sale: sale.number, at: sale.at, systemHad: had, sold: line.qty, by: sale.staff ?? STAFF.name, status: "to_review" });
        }
      }
      setFlags((current) => [...newFlags, ...current]);
      setSales((current) => [{ ...sale, stockFlag: newFlags.length > 0 }, ...current]);
      log(sale.lines.map((line) => ({ id: id(), sku: line.sku, at: sale.at, type: "Sold in store", change: -line.qty, by: sale.staff ?? STAFF.name, note: `Sale ${sale.number}` })));
    },
    [items, log],
  );

  const setStock = useCallback(
    (sku: string, onHand: number, note: string, type = "Correction") => {
      const before = items.find((entry) => entry.sku === sku)?.stock ?? 0;
      setItems((current) => current.map((entry) => (entry.sku === sku ? { ...entry, stock: onHand } : entry)));
      log([{ id: id(), sku, at: new Date().toISOString(), type, change: onHand - before, by: STAFF.name, note }]);
    },
    [items, log],
  );

  const receive = useCallback(
    (sku: string, units: number) => {
      setItems((current) => current.map((entry) => (entry.sku === sku ? { ...entry, stock: entry.stock + units } : entry)));
      log([{ id: id(), sku, at: new Date().toISOString(), type: "Stock added", change: units, by: STAFF.name, note: "Received by scanning" }]);
    },
    [log],
  );

  const linkBarcode = useCallback((sku: string, barcode: string) => {
    setItems((current) => current.map((entry) => (entry.sku === sku ? { ...entry, supplierBarcode: barcode } : entry)));
  }, []);

  const resolveFlag = useCallback(
    (flagId: string, counted: number) => {
      const flag = flags.find((entry) => entry.id === flagId);
      if (!flag) return;
      setFlags((current) => current.map((entry) => (entry.id === flagId ? { ...entry, status: "resolved", resolution: `Recounted: ${counted} on the shelf` } : entry)));
      setStock(flag.sku, counted, `Recount after sale ${flag.sale}`, "Recount");
    },
    [flags, setStock],
  );

  const value = useMemo(
    () => ({ items, sales, flags, movements, recordSale, setStock, receive, linkBarcode, resolveFlag }),
    [items, sales, flags, movements, recordSale, setStock, receive, linkBarcode, resolveFlag],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function usePrototypeStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("usePrototypeStore must be used inside PrototypeStoreProvider");
  return store;
}
