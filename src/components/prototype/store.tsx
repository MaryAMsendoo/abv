"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  CLOSED_SHIFTS,
  ITEMS,
  PEOPLE,
  POS_TERMINALS,
  SALES,
  STOCK_FLAGS,
  type Item,
  type Sale,
  type Shift,
  type StockFlag,
  type Terminal,
} from "./data";

/** A line in an item's stock history, as the Stock page shows it. */
export type Movement = { id: string; sku: string; at: string; type: string; change: number; by: string; note: string };

type Person = (typeof PEOPLE)[number];

type Store = {
  me: Person;
  setMe: (id: string) => void;
  can: { discount: boolean; seeCost: boolean; managePos: boolean };
  items: Item[];
  sales: Sale[];
  flags: StockFlag[];
  movements: Movement[];
  terminals: Terminal[];
  saveTerminal: (terminal: Terminal) => void;
  /** The till session the signed-in person has open, if any. */
  myShift: Shift | null;
  openShifts: Shift[];
  closedShifts: Shift[];
  openShift: (float: number) => void;
  closeShift: (counted: { cash: number; pos: number }, expected: { cash: number; pos: number }, note: string) => void;
  recordSale: (sale: Sale) => void;
  receive: (sku: string, units: number) => void;
  linkBarcode: (sku: string, barcode: string) => void;
  resolveFlag: (id: string, counted: number) => void;
};

const StoreContext = createContext<Store | null>(null);

let nextId = 1;
const newId = (prefix: string) => `${prefix}${nextId++}`;

/**
 * The prototype's pretend database, shared by every screen while the page
 * is open. Refreshing the page resets it.
 */
export function PrototypeStoreProvider({ children }: { children: ReactNode }) {
  const [meId, setMeId] = useState("blessing");
  const [items, setItems] = useState<Item[]>(ITEMS);
  const [sales, setSales] = useState<Sale[]>(SALES);
  const [flags, setFlags] = useState<StockFlag[]>(STOCK_FLAGS);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [terminals, setTerminals] = useState<Terminal[]>(POS_TERMINALS);
  // Samuel already has the till open today, to show more than one person working.
  const [openShifts, setOpenShifts] = useState<Shift[]>([
    { id: "s4", staff: "Samuel Ade", openedAt: "2026-12-01T09:04:00", float: 10000, sales: ["ABV-S7K2M1"] },
  ]);
  const [closedShifts, setClosedShifts] = useState<Shift[]>(CLOSED_SHIFTS);

  const me = PEOPLE.find((person) => person.id === meId) ?? PEOPLE[1]!;
  const can = {
    discount: me.role !== "staff",
    seeCost: me.role === "super_admin",
    managePos: me.role !== "staff",
  };
  const myShift = openShifts.find((shift) => shift.staff === me.name) ?? null;

  const log = useCallback((entries: Movement[]) => setMovements((current) => [...entries, ...current]), []);

  const openShift = useCallback(
    (float: number) => {
      setOpenShifts((current) => [...current, { id: newId("s"), staff: me.name, openedAt: new Date().toISOString(), float, sales: [] }]);
    },
    [me.name],
  );

  const closeShift = useCallback(
    (counted: { cash: number; pos: number }, expected: { cash: number; pos: number }, note: string) => {
      const shift = openShifts.find((entry) => entry.staff === me.name);
      if (!shift) return;
      setOpenShifts((current) => current.filter((entry) => entry.id !== shift.id));
      setClosedShifts((current) => [
        {
          ...shift,
          closedAt: new Date().toISOString(),
          expectedCash: expected.cash,
          countedCash: counted.cash,
          expectedPos: expected.pos,
          countedPos: counted.pos,
          note: note || undefined,
        },
        ...current,
      ]);
    },
    [openShifts, me.name],
  );

  const recordSale = useCallback(
    (sale: Sale) => {
      setItems((current) =>
        current.map((entry) => {
          const line = sale.lines.find((saleLine) => saleLine.sku === entry.sku);
          return line ? { ...entry, stock: Math.max(entry.stock - line.qty, 0) } : entry;
        }),
      );
      const newFlags: StockFlag[] = [];
      for (const line of sale.lines) {
        const had = items.find((entry) => entry.sku === line.sku)?.stock ?? 0;
        if (line.qty > had) {
          newFlags.push({ id: newId("f"), sku: line.sku, sale: sale.number, at: sale.at, systemHad: had, sold: line.qty, by: me.name, status: "to_review" });
        }
      }
      setFlags((current) => [...newFlags, ...current]);
      setSales((current) => [{ ...sale, staff: me.name, stockFlag: newFlags.length > 0 }, ...current]);
      setOpenShifts((current) => current.map((shift) => (shift.staff === me.name ? { ...shift, sales: [...shift.sales, sale.number] } : shift)));
      log(sale.lines.map((line) => ({ id: newId("m"), sku: line.sku, at: sale.at, type: "Sold in store", change: -line.qty, by: me.name, note: `Sale ${sale.number}` })));
    },
    [items, log, me.name],
  );

  const setStock = useCallback(
    (sku: string, onHand: number, note: string, type: string) => {
      const before = items.find((entry) => entry.sku === sku)?.stock ?? 0;
      setItems((current) => current.map((entry) => (entry.sku === sku ? { ...entry, stock: onHand } : entry)));
      log([{ id: newId("m"), sku, at: new Date().toISOString(), type, change: onHand - before, by: me.name, note }]);
    },
    [items, log, me.name],
  );

  const receive = useCallback(
    (sku: string, units: number) => {
      setItems((current) => current.map((entry) => (entry.sku === sku ? { ...entry, stock: entry.stock + units } : entry)));
      log([{ id: newId("m"), sku, at: new Date().toISOString(), type: "Stock added", change: units, by: me.name, note: "Received by scanning" }]);
    },
    [log, me.name],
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

  const saveTerminal = useCallback((terminal: Terminal) => {
    setTerminals((current) => (current.some((entry) => entry.id === terminal.id) ? current.map((entry) => (entry.id === terminal.id ? terminal : entry)) : [...current, terminal]));
  }, []);

  const value: Store = {
    me,
    setMe: setMeId,
    can,
    items,
    sales,
    flags,
    movements,
    terminals,
    saveTerminal,
    myShift,
    openShifts,
    closedShifts,
    openShift,
    closeShift,
    recordSale,
    receive,
    linkBarcode,
    resolveFlag,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function usePrototypeStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("usePrototypeStore must be used inside PrototypeStoreProvider");
  return store;
}

/** "POS 1 · Front counter" for a terminal id, using the current terminal list. */
export function useTerminalLabel() {
  const { terminals } = usePrototypeStore();
  return (id?: string) => {
    const terminal = terminals.find((entry) => entry.id === id);
    return terminal ? `${terminal.name} · ${terminal.location}` : "POS";
  };
}
