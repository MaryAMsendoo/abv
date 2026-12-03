"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { fetchAdminInventory, type AdminInventoryRecord } from "@/services/adminInventoryApi";
import { labelsPdfUrl } from "@/services/storeSalesApi";
import { LABEL_SIZES, NiimbotLabels } from "./NiimbotLabels";

type Choice = { record: AdminInventoryRecord; copies: number };
type Layout = "niimbot" | "roll" | "sheet";

/** "Colour: Brown, Size: 39" → "Brown · 39" for the label. */
function optionValues(options: string): string {
  return options
    .split(", ")
    .map((part) => part.split(": ").slice(1).join(": ") || part)
    .filter(Boolean)
    .join(" · ");
}

function remembered<T extends string>(key: string, fallback: T, allowed: readonly T[]): T {
  try {
    const value = window.localStorage.getItem(key) as T | null;
    return value && allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Choose items and how many labels of each, then open the PDF to print. */
export function LabelsPage() {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("sku") ?? "");
  const [results, setResults] = useState<AdminInventoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [chosen, setChosen] = useState<Choice[]>([]);
  const [layout, setLayoutState] = useState<Layout>("niimbot");
  const [sizeId, setSizeIdState] = useState("50x30");
  const size = LABEL_SIZES.find((entry) => entry.id === sizeId) ?? LABEL_SIZES[0]!;

  // The printer and roll size are remembered on this device.
  useEffect(() => {
    setLayoutState(remembered<Layout>("abv-label-layout", "niimbot", ["niimbot", "roll", "sheet"]));
    setSizeIdState(remembered("abv-label-size", "50x30", LABEL_SIZES.map((entry) => entry.id)));
  }, []);
  function setLayout(next: Layout) {
    setLayoutState(next);
    try {
      window.localStorage.setItem("abv-label-layout", next);
    } catch {
      // Not remembered in a private window; that's fine.
    }
  }
  function setSizeId(next: string) {
    setSizeIdState(next);
    try {
      window.localStorage.setItem("abv-label-size", next);
    } catch {
      // As above.
    }
  }
  const preloaded = useRef(false);
  const total = chosen.reduce((sum, choice) => sum + choice.copies, 0);

  // Picking an item adds it and hides the other matches (no scrolling past them).
  const [picked, setPicked] = useState<string | null>(null);
  function pick(record: AdminInventoryRecord, copies = 1) {
    add(record, copies);
    setPicked(record.productName);
    setSearch("");
  }

  function add(record: AdminInventoryRecord, copies = 1) {
    setChosen((current) =>
      current.some((choice) => choice.record.variantId === record.variantId)
        ? current.map((choice) => (choice.record.variantId === record.variantId ? { ...choice, copies: choice.copies + copies } : choice))
        : [...current, { record, copies }],
    );
  }

  function setCopies(variantId: string, copies: number) {
    setChosen((current) =>
      copies <= 0 ? current.filter((choice) => choice.record.variantId !== variantId) : current.map((choice) => (choice.record.variantId === variantId ? { ...choice, copies: Math.min(copies, 1000) } : choice)),
    );
  }

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchAdminInventory({ search: search.trim(), level: "all", page: 1, limit: 20 })
        .then((response) => {
          if (!active) return;
          setResults(response.data);
          // Opened from a Stock row (?sku=…): add that item once.
          const sku = params.get("sku");
          if (sku && !preloaded.current) {
            preloaded.current = true;
            const match = response.data.find((record) => record.sku === sku);
            if (match) add(match);
          }
        })
        .catch(() => active && setResults([]))
        .finally(() => active && setLoading(false));
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // `params` is read once for the preload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <Link className="text-sm font-medium text-muted hover:text-foreground" href="/admin/inventory">← Stock</Link>
      <PageHeading
        description="Each label shows the logo, the item, its colour and size, and a barcode of the item's code (no price). Scanning it at the till adds that exact item to the sale."
        eyebrow="Products"
        title="Print labels"
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="grid content-start gap-4">
          <label className="grid gap-1.5 text-sm font-medium" htmlFor="labels-search">
            Find items
            <input
              className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm focus:border-brand-copper focus:bg-white"
              id="labels-search"
              onChange={(event) => {
                setSearch(event.target.value);
                setPicked(null);
              }}
              placeholder="Product name, SKU or supplier barcode"
              value={search}
            />
          </label>
          {picked ? (
            <p className="rounded-md bg-success/10 px-4 py-3 text-sm text-success" role="status">
              {picked} added. Search for the next item.
            </p>
          ) : loading && results.length === 0 ? (
            <p className="text-sm text-muted" role="status">Searching…</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted">Nothing matches that search.</p>
          ) : (
            <ul className="grid gap-2">
              {results.map((record) => (
                <li className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2" key={record.variantId}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-5">{record.productName}</p>
                    <p className="text-xs text-muted">{[record.options, record.sku, `${record.onHand} on hand`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => pick(record)} variant="outline">+ 1</Button>
                    {record.onHand > 1 && (
                      <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => pick(record, record.onHand)} title="One label for each unit on hand" variant="outline">
                        + {record.onHand}
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="grid content-start gap-4">
          <h2 className="text-lg font-semibold">To print</h2>
          {chosen.length === 0 ? (
            <p className="rounded-md bg-surface px-4 py-6 text-center text-sm text-muted">Add items from the list.</p>
          ) : (
            <ul className="grid gap-2">
              {chosen.map(({ record, copies }) => (
                <li className="flex items-center gap-3" key={record.variantId}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{record.productName}</p>
                    <p className="truncate text-xs text-muted">{record.options || record.sku}</p>
                  </div>
                  <input
                    aria-label={`Labels for ${record.productName}`}
                    className="h-9 w-16 rounded-md border border-border text-center tabular-nums"
                    inputMode="numeric"
                    onChange={(event) => setCopies(record.variantId, Number(event.target.value.replace(/\D/g, "")) || 0)}
                    value={copies}
                  />
                  <button aria-label={`Remove ${record.productName}`} className="text-sm text-muted hover:text-danger" onClick={() => setCopies(record.variantId, 0)} type="button">
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          <fieldset className="grid gap-2 border-t border-border pt-4">
            <legend className="text-sm font-semibold">Printer</legend>
            <label className="flex items-start gap-2 text-sm">
              <input checked={layout === "niimbot"} className="mt-1" name="layout" onChange={() => setLayout("niimbot")} type="radio" />
              <span>NIIMBOT (label printer app) <span className="block text-xs text-muted">One picture per item at your roll&apos;s size, to share into the NIIMBOT app</span></span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input checked={layout === "roll"} className="mt-1" name="layout" onChange={() => setLayout("roll")} type="radio" />
              <span>Label printer on a computer <span className="block text-xs text-muted">PDF, one 50 × 30 mm label per page</span></span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input checked={layout === "sheet"} className="mt-1" name="layout" onChange={() => setLayout("sheet")} type="radio" />
              <span>A4 sticker sheet <span className="block text-xs text-muted">PDF, 24 labels a page (3 × 8, 70 × 37 mm), any printer</span></span>
            </label>
          </fieldset>

          {layout === "niimbot" ? (
            <div className="grid gap-4 border-t border-border pt-4">
              <label className="grid gap-1.5 text-sm font-semibold" htmlFor="label-size">
                Label size (as on the roll)
                <select
                  className="min-h-11 rounded-md border border-border bg-white px-3 text-sm font-normal"
                  id="label-size"
                  onChange={(event) => setSizeId(event.target.value)}
                  value={sizeId}
                >
                  {LABEL_SIZES.map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.label}</option>
                  ))}
                </select>
              </label>
              <p className="text-xs leading-5 text-muted">
                Best: <strong className="text-foreground">Connect printer</strong> below and print straight from this page (Chrome on Android).
                Or send the pictures to the NIIMBOT app:
              </p>
              <ol className="grid list-decimal gap-1 rounded-md bg-surface px-6 py-3 text-xs leading-5 text-muted">
                <li>Tap <strong className="text-foreground">Share to app</strong> and choose NIIMBOT, or <strong className="text-foreground">Save picture</strong>.</li>
                <li>In the NIIMBOT app: new label at the same size → <strong className="text-foreground">Image</strong> → pick the picture → stretch it to fill the label.</li>
                <li>Set <strong className="text-foreground">Copies</strong> to the number shown, then print.</li>
              </ol>
              <NiimbotLabels
                items={chosen.map((choice) => ({
                  variantId: choice.record.variantId,
                  productName: choice.record.productName,
                  options: optionValues(choice.record.options),
                  sku: choice.record.sku,
                  copies: choice.copies,
                }))}
                onPrinted={() => setChosen([])}
                size={size}
              />
            </div>
          ) : (
            <>
              <Button
                disabled={total === 0 || total > 1000}
                onClick={() => {
                  window.open(labelsPdfUrl(chosen.map((choice) => ({ variantId: choice.record.variantId, copies: choice.copies })), layout), "_blank", "noopener");
                  // Printed: start the next batch from nothing.
                  setChosen([]);
                }}
                variant="secondary"
              >
                Open {total} label{total === 1 ? "" : "s"} to print
              </Button>
              <p className="text-xs text-muted">The labels open as a PDF in a new tab. Print at 100% (actual size), not “fit to page”.</p>
            </>
          )}
          {total > 1000 && <p className="text-sm text-danger">Print at most 1,000 labels at a time.</p>}
        </Card>
      </div>
    </div>
  );
}
