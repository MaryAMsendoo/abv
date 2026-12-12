"use client";

// Products → Cost prices (Super Admin only): every product still without a
// cost price, with a box to fill it in on the spot (products with several
// colours/sizes get the same card as the product page). Items sold without a
// cost price are left out of profit, so the ones selling come first.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { NumberInput } from "@/components/ui/NumberInput";
import { ProductCostCard } from "@/components/admin/products/ProductCostCard";
import { fetchProductsMissingCost, nairaToKobo, saveProductCosts, type ProductCosts, type ProductMissingCost } from "@/services/storeSalesApi";
import { naira } from "@/components/admin/store/StoreBits";

/** Every colour/size now has a cost: the product's own, or a different one. */
function complete(costs: ProductCosts): boolean {
  return costs.costPriceKobo !== null || costs.variants.every((variant) => variant.costOverrideKobo !== null);
}

function Row({ product, onSaved }: { product: ProductMissingCost; onSaved: (id: string) => void }) {
  // Several colours/sizes: the same card as on the product page (one cost, or one per colour).
  if (product.variantsWithoutCost > 1) {
    return (
      <li className="grid gap-4 rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)]">
        <Summary product={product} />
        <ProductCostCard
          embedded
          onSaved={(costs) => {
            if (complete(costs)) onSaved(product.productId);
          }}
          priceKobo={product.priceKobo}
          productId={product.productId}
        />
      </li>
    );
  }
  return <SingleRow onSaved={onSaved} product={product} />;
}

function Summary({ product }: { product: ProductMissingCost }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small product thumbnail
        <img alt="" className="size-14 shrink-0 rounded-md bg-surface object-contain p-1" src={product.imageUrl} />
      ) : (
        <span className="size-14 shrink-0 rounded-md bg-surface" />
      )}
      <div className="min-w-0">
        <Link className="block truncate font-semibold text-foreground hover:text-brand-copper" href={`/admin/products/${product.productId}`}>
          {product.name}
        </Link>
        <p className="text-xs text-muted">
          {product.categoryName} · sells at {naira(product.priceKobo)} · {product.onHand} in stock
          {product.variantsWithoutCost > 1 ? ` · ${product.variantsWithoutCost} colours/sizes` : ""}
          {product.publicationState === "draft" ? " · draft" : ""}
        </p>
        {product.soldWithoutCost30Days > 0 && (
          <Badge className="mt-1" tone="warning">
            {product.soldWithoutCost30Days} sold in 30 days, left out of profit
          </Badge>
        )}
      </div>
    </div>
  );
}

function SingleRow({ product, onSaved }: { product: ProductMissingCost; onSaved: (id: string) => void }) {
  const toast = useToast();
  const [cost, setCost] = useState("");
  const [saving, setSaving] = useState(false);
  const costKobo = nairaToKobo(cost);
  const margin = costKobo !== null && product.priceKobo > 0 ? Math.round(((product.priceKobo - costKobo) / product.priceKobo) * 100) : null;

  async function save() {
    if (costKobo === null) return;
    setSaving(true);
    try {
      await saveProductCosts(product.productId, { costPriceKobo: costKobo, variants: [] });
      toast(`${product.name}: cost price saved.`, { tone: "success", title: "Cost price" });
      onSaved(product.productId);
    } catch (error) {
      toast(error instanceof Error ? error.message : "The cost price wasn't saved.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="grid gap-3 rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <Summary product={product} />
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <label className="grid gap-1 text-xs font-medium text-muted">
          Cost price (NGN)
          <NumberInput
            aria-label={`Cost price for ${product.name}`}
            className="min-h-10 w-36 rounded-md border border-border bg-white px-3 text-sm text-foreground tabular-nums"
            decimal
            onChange={(event) => setCost(event.target.value)}
            placeholder="e.g. 12,000"
            value={cost}
          />
        </label>
        <Button className="min-h-10" disabled={costKobo === null || saving} type="submit" variant="secondary">
          {saving ? "Saving…" : "Save"}
        </Button>
        {margin !== null && (
          <span className={`basis-full text-xs ${margin < 0 ? "text-danger" : "text-muted"}`}>
            Profit per item {naira(product.priceKobo - costKobo!)} ({margin}%)
          </span>
        )}
      </form>
    </li>
  );
}

export function CostPricesPage() {
  const [products, setProducts] = useState<ProductMissingCost[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setProducts(await fetchProductsMissingCost());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The list didn't load.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        description="Products that still need a cost price. Items sold without one are left out of your profit, so fill in the ones selling first. Only you can see cost prices."
        eyebrow="Products"
        title="Cost prices"
      />
      {error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="The list didn't load" />
      ) : !products ? (
        <div aria-busy className="h-48 animate-pulse rounded-lg bg-border/60" />
      ) : products.length === 0 ? (
        <EmptyState description="Every product has a cost price, so your profit figures are complete." title="All done" />
      ) : (
        <>
          <p className="text-sm text-muted">
            {products.length} product{products.length === 1 ? "" : "s"} without a cost price. For items with several colours, one cost covers
            them all, or give a colour its own cost.
          </p>
          <ul className="grid gap-3">
            {products.map((product) => (
              <Row
                key={product.productId}
                onSaved={(id) => setProducts((current) => (current ?? []).filter((item) => item.productId !== id))}
                product={product}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
