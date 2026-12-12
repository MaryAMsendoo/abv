"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { formatNaira } from "@/lib/currency";
import { fetchProductCosts, nairaToKobo, saveProductCosts, type ProductCosts } from "@/services/storeSalesApi";

const COLOUR = /^colou?r$/i;

/** Variants grouped by colour (or one row per variant when there's no colour). */
function groupsOf(costs: ProductCosts) {
  const groups = new Map<string, { label: string; variantIds: string[]; overrideKobo: number | null }>();
  for (const variant of costs.variants) {
    const colourKey = Object.keys(variant.options).find((key) => COLOUR.test(key));
    const label = colourKey ? variant.options[colourKey]! : Object.values(variant.options).join(" · ") || variant.sku;
    const group = groups.get(label) ?? { label, variantIds: [], overrideKobo: null };
    group.variantIds.push(variant.variantId);
    group.overrideKobo ??= variant.costOverrideKobo;
    groups.set(label, group);
  }
  return [...groups.values()];
}

const text = (kobo: number | null) => (kobo === null ? "" : String(kobo / 100));

/**
 * Super Admin only (costs.view): what each item cost to buy. Each sale saves
 * the cost at that moment, so changing it later never rewrites past profit.
 */
export function ProductCostCard({
  productId,
  priceKobo,
  onSaved,
  embedded = false,
}: {
  productId: string;
  priceKobo: number;
  /** Called with the saved costs (e.g. the Cost prices page drops the product from its list). */
  onSaved?: (costs: ProductCosts) => void;
  /** Inside another card: no title or border of its own. */
  embedded?: boolean;
}) {
  const toast = useToast();
  const uid = useId();
  const [costs, setCosts] = useState<ProductCosts | null>(null);
  const [error, setError] = useState("");
  const [main, setMain] = useState("");
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const apply = useCallback((next: ProductCosts) => {
    setCosts(next);
    setMain(text(next.costPriceKobo));
    setOverrides(Object.fromEntries(groupsOf(next).map((group) => [group.label, text(group.overrideKobo)])));
  }, []);

  useEffect(() => {
    let active = true;
    fetchProductCosts(productId)
      .then((result) => active && apply(result))
      .catch((requestError: unknown) => active && setError(requestError instanceof Error ? requestError.message : "Couldn't load the cost prices."));
    return () => {
      active = false;
    };
  }, [apply, productId]);

  const groups = costs ? groupsOf(costs) : [];
  const mainKobo = nairaToKobo(main);
  const invalid = (main.trim() !== "" && mainKobo === null) || Object.values(overrides).some((value) => value.trim() !== "" && nairaToKobo(value) === null);
  const margin = mainKobo !== null && priceKobo > 0 ? Math.round(((priceKobo - mainKobo) / priceKobo) * 1000) / 10 : null;

  async function save() {
    if (!costs || invalid) return;
    setSaving(true);
    try {
      const variants = groups.flatMap((group) => {
        const overrideKobo = nairaToKobo(overrides[group.label] ?? "");
        return group.variantIds.map((variantId) => ({ variantId, costOverrideKobo: overrideKobo }));
      });
      const saved = await saveProductCosts(productId, { costPriceKobo: mainKobo, variants });
      apply(saved);
      toast("Cost prices saved. New sales use them from now on.", { tone: "success", title: "Cost price" });
      onSaved?.(saved);
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "Couldn't save the cost prices.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className={embedded ? "border-0! bg-transparent! shadow-none!" : undefined} padded={!embedded}>
      {!embedded && (
        <div>
          <h2 className="text-lg font-semibold text-foreground">Cost price</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
            What you paid for this item. Only the Super Admin sees it. Each sale keeps the cost at that moment, so changing
            it later doesn&apos;t change past profit.
          </p>
        </div>
      )}
      {error ? (
        <p className="mt-4 text-sm text-danger" role="alert">{error}</p>
      ) : !costs ? (
        <p className="mt-4 text-sm text-muted" role="status">Loading…</p>
      ) : (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-[16rem_1fr] sm:items-end">
            <Input id={`${uid}-cost-main`} label="Cost price (NGN)" onChange={(event) => setMain(event.target.value)} placeholder="Not set" step="any" type="number" value={main} />
            <p className="pb-3 text-sm text-muted">
              Sells at {formatNaira(priceKobo / 100)}
              {margin !== null && (
                <>
                  {" "}· profit {formatNaira((priceKobo - (mainKobo ?? 0)) / 100)} ·{" "}
                  <strong className={margin < 0 ? "text-danger" : "text-foreground"}>{margin}% margin</strong>
                </>
              )}
            </p>
          </div>
          {groups.length > 1 && (
            <div className="mt-5 grid gap-3">
              <p className="text-sm font-medium text-foreground">A different cost for one colour? <span className="font-normal text-muted">(leave empty to use the cost above)</span></p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {groups.map((group) => (
                  <Input
                    id={`${uid}-cost-${group.label}`}
                    key={group.label}
                    label={group.label}
                    onChange={(event) => setOverrides((current) => ({ ...current, [group.label]: event.target.value }))}
                    placeholder={main ? `Same: ${formatNaira(Number(main.replace(/,/g, "")) || 0)}` : "Not set"}
                    step="any"
                    type="number"
                    value={overrides[group.label] ?? ""}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <Button disabled={saving || invalid} onClick={() => void save()}>
              {saving ? "Saving..." : "Save cost price"}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
