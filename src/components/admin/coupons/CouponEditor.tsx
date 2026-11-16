"use client";

import { useState, type FormEvent } from "react";
import { useProductSearch } from "@/components/admin/products/useProductSearch";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import type { RealCategory } from "@/services/catalogApi";
import type { CouponInput, CouponScope, StaffCoupon } from "@/services/couponsApi";

type CouponEditorProps = {
  existing: StaffCoupon | null;
  categories: RealCategory[];
  busy: boolean;
  error: string;
  onSave: (input: CouponInput) => void;
  onCancel: () => void;
};

/** "2026-11-09T14:30" for a datetime-local input, in the browser's time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function nairaToKobo(value: string): number | null {
  const trimmed = value.trim();
  return /^[0-9]{1,9}$/.test(trimmed) ? Number(trimmed) * 100 : null;
}

function koboToNaira(value: number | null): string {
  return value === null ? "" : String(Math.round(value / 100));
}

export function CouponEditor({ existing, categories, busy, error, onSave, onCancel }: CouponEditorProps) {
  const [code, setCode] = useState(existing?.code ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(existing?.discountType ?? "percent");
  const [percentOff, setPercentOff] = useState(existing?.percentOff ? String(existing.percentOff) : "10");
  const [amountOff, setAmountOff] = useState(koboToNaira(existing?.amountOffKobo ?? null));
  const [maxDiscount, setMaxDiscount] = useState(koboToNaira(existing?.maxDiscountKobo ?? null));
  const [minimum, setMinimum] = useState(existing ? koboToNaira(existing.minimumSubtotalKobo) : "");
  const [scope, setScope] = useState<CouponScope>(existing?.scope ?? "all");
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? "");
  // The chosen products, with their names (they may not be in the search results).
  const [chosen, setChosen] = useState<Array<{ id: string; name: string }>>(
    existing?.products.map((product) => ({ id: product.id, name: product.name })) ?? [],
  );
  const productIds = chosen.map((product) => product.id);
  const [productSearch, setProductSearch] = useState("");
  const productResults = useProductSearch(productSearch);
  const [startsAt, setStartsAt] = useState(toLocalInput(existing?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(existing?.endsAt ?? null));
  const [usageLimit, setUsageLimit] = useState(existing?.usageLimit ? String(existing.usageLimit) : "");
  const [perCustomer, setPerCustomer] = useState(String(existing?.perCustomerLimit ?? 1));
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [formError, setFormError] = useState("");

  const matchingProducts = productResults.results.filter((product) => product.publicationState !== "archived");

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    const percent = Number(percentOff);
    if (discountType === "percent" && !(Number.isInteger(percent) && percent >= 1 && percent <= 90)) {
      setFormError("The percentage must be a whole number from 1 to 90.");
      return;
    }
    if (discountType === "fixed" && !nairaToKobo(amountOff)) {
      setFormError("Enter the amount off in naira.");
      return;
    }
    onSave({
      code: code.trim(),
      description: description.trim(),
      discountType,
      percentOff: discountType === "percent" ? percent : null,
      amountOffKobo: discountType === "fixed" ? nairaToKobo(amountOff) : null,
      maxDiscountKobo: discountType === "percent" ? nairaToKobo(maxDiscount) : null,
      minimumSubtotalKobo: nairaToKobo(minimum) ?? 0,
      scope,
      categoryId: scope === "category" ? categoryId || null : null,
      productIds: scope === "products" ? productIds : [],
      startsAt: fromLocalInput(startsAt),
      endsAt: fromLocalInput(endsAt),
      usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
      perCustomerLimit: Math.max(1, Number(perCustomer) || 1),
      isActive,
    });
  }

  const shown = formError || error;

  return (
    <div>
      <form className="grid gap-6" onSubmit={submit}>
        <p className="text-sm text-muted">
          The discount comes off the items, not delivery. Saving asks for your PIN.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            autoComplete="off"
            id="coupon-code"
            label="Code"
            maxLength={30}
            onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
            placeholder="e.g. VERA10"
            required
            value={code}
          />
          <label className="inline-flex min-h-11 items-center gap-2 self-end text-sm text-foreground">
            <input checked={isActive} id="coupon-active" onChange={(event) => setIsActive(event.target.checked)} type="checkbox" />
            Customers can use this code
          </label>
          <div className="sm:col-span-2">
            <Textarea
              id="coupon-description"
              label="Note for customers (optional)"
              maxLength={200}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Shown when the code is applied, e.g. 10% off your first order"
              value={description}
            />
          </div>
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold text-foreground">Discount</legend>
          <Select
            id="coupon-type"
            label="Type"
            onChange={(event) => setDiscountType(event.target.value === "fixed" ? "fixed" : "percent")}
            value={discountType}
          >
            <option value="percent">Percentage off</option>
            <option value="fixed">Naira amount off</option>
          </Select>
          {discountType === "percent" ? (
            <>
              <Input id="coupon-percent" type="number" label="Percent off (1–90)" onChange={(event) => setPercentOff(event.target.value)} value={percentOff} />
              <Input id="coupon-max" type="number" label="Most it can take off, ₦ (optional)" onChange={(event) => setMaxDiscount(event.target.value)} value={maxDiscount} />
            </>
          ) : (
            <Input id="coupon-amount" type="number" label="Amount off, ₦" onChange={(event) => setAmountOff(event.target.value)} value={amountOff} />
          )}
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold text-foreground">Applies to</legend>
          <Select
            id="coupon-scope"
            label="Items"
            onChange={(event) => setScope(event.target.value as CouponScope)}
            value={scope}
          >
            <option value="all">Everything in the cart</option>
            <option value="category">One category</option>
            <option value="products">Chosen products</option>
          </Select>
          {scope === "category" && (
            <Select id="coupon-category" label="Category" onChange={(event) => setCategoryId(event.target.value)} value={categoryId}>
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          )}
          {scope === "products" && (
            <div className="grid gap-2 sm:col-span-2">
              <Input
                id="coupon-product-search"
                label={`Products (${productIds.length} chosen)`}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Search products by name"
                value={productSearch}
              />
              {chosen.length > 0 && (
                <ul aria-label="Chosen products" className="flex flex-wrap gap-1.5">
                  {chosen.map((product) => (
                    <li
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle py-1 pl-3 pr-1 text-xs"
                      key={product.id}
                    >
                      {product.name}
                      <button
                        aria-label={`Remove ${product.name}`}
                        className="grid size-5 place-items-center rounded-full text-muted hover:bg-white hover:text-danger"
                        onClick={() => setChosen((current) => current.filter((entry) => entry.id !== product.id))}
                        type="button"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="grid max-h-56 gap-1 overflow-y-auto rounded-md border border-border p-2 text-sm">
                {matchingProducts.map((product) => (
                  <li key={product.id}>
                    <label className="flex items-center gap-2">
                      <input
                        checked={productIds.includes(product.id)}
                        onChange={(event) =>
                          setChosen((current) =>
                            event.target.checked
                              ? [...current, { id: product.id, name: product.name }]
                              : current.filter((entry) => entry.id !== product.id),
                          )
                        }
                        type="checkbox"
                      />
                      {product.name}
                      <span className="text-xs text-muted">· {product.categoryName}</span>
                    </label>
                  </li>
                ))}
                {matchingProducts.length === 0 && (
                  <li className="text-muted">{productResults.loading ? "Searching…" : "No products match."}</li>
                )}
              </ul>
            </div>
          )}
          <Input
            id="coupon-minimum"
            type="number"
            label="Minimum cart value, ₦ (optional)"
            onChange={(event) => setMinimum(event.target.value)}
            value={minimum}
          />
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold text-foreground">When and how often</legend>
          <Input id="coupon-starts" label="Starts (empty: now)" onChange={(event) => setStartsAt(event.target.value)} type="datetime-local" value={startsAt} />
          <Input id="coupon-ends" label="Ends (empty: no end)" onChange={(event) => setEndsAt(event.target.value)} type="datetime-local" value={endsAt} />
          <Input id="coupon-limit" type="number" label="Total uses (empty: no limit)" onChange={(event) => setUsageLimit(event.target.value)} value={usageLimit} />
          <Input id="coupon-per-customer" type="number" label="Uses per customer" onChange={(event) => setPerCustomer(event.target.value)} value={perCustomer} />
        </fieldset>

        {shown && <p className="text-sm text-danger" role="alert">{shown}</p>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy || code.trim().length < 3} type="submit">
            {busy ? "Saving…" : existing ? "Save changes" : "Create coupon"}
          </Button>
          <Button onClick={onCancel} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
