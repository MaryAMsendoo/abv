"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeading } from "@/components/ui/PageHeading";
import { fetchAdminInventory, type AdminInventoryRecord } from "@/services/adminInventoryApi";
import { labelsPdfUrl } from "@/services/storeSalesApi";

type Choice = { record: AdminInventoryRecord; copies: number };

/** Choose items and how many labels of each, then open the PDF to print. */
export function LabelsPage() {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("sku") ?? "");
  const [results, setResults] = useState<AdminInventoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [chosen, setChosen] = useState<Choice[]>([]);
  const [layout, setLayout] = useState<"sheet" | "roll">("sheet");
  const preloaded = useRef(false);
  const total = chosen.reduce((sum, choice) => sum + choice.copies, 0);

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
        description="Each label shows the logo, price, item, colour and size, and a barcode of the item's code. Scanning it at the till adds that exact item to the sale."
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Product name, SKU or supplier barcode"
              value={search}
            />
          </label>
          {loading && results.length === 0 ? (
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
                    <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => add(record)} variant="outline">+ 1</Button>
                    {record.onHand > 1 && (
                      <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => add(record, record.onHand)} title="One label for each unit on hand" variant="outline">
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
            <legend className="text-sm font-semibold">Paper</legend>
            <label className="flex items-start gap-2 text-sm">
              <input checked={layout === "sheet"} className="mt-1" name="layout" onChange={() => setLayout("sheet")} type="radio" />
              <span>A4 sticker sheet <span className="block text-xs text-muted">24 labels a page (3 × 8, 70 × 37 mm), any printer</span></span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input checked={layout === "roll"} className="mt-1" name="layout" onChange={() => setLayout("roll")} type="radio" />
              <span>Label printer roll <span className="block text-xs text-muted">One 50 × 30 mm label per page</span></span>
            </label>
          </fieldset>

          <Button
            disabled={total === 0 || total > 1000}
            onClick={() => window.open(labelsPdfUrl(chosen.map((choice) => ({ variantId: choice.record.variantId, copies: choice.copies })), layout), "_blank", "noopener")}
            variant="secondary"
          >
            Open {total} label{total === 1 ? "" : "s"} to print
          </Button>
          {total > 1000 && <p className="text-sm text-danger">Print at most 1,000 labels at a time.</p>}
          <p className="text-xs text-muted">The labels open as a PDF in a new tab. Print at 100% (actual size), not “fit to page”.</p>
        </Card>
      </div>
    </div>
  );
}
