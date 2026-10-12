"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import type { AdminCouponRecord, AdminCouponScope } from "@/data/admin/types";

export type CouponFormValues = {
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  value: string;
  minimumSpend: string;
  scope: AdminCouponScope;
  scopeTarget: string;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
};

export type CouponFormErrors = Partial<Record<keyof CouponFormValues, string>>;

export const emptyCouponForm: CouponFormValues = {
  code: "",
  description: "",
  discountType: "percent",
  value: "",
  minimumSpend: "0",
  scope: "all-products",
  scopeTarget: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "100",
};

const SCOPES: AdminCouponScope[] = ["all-products", "category", "single-product"];

const SCOPE_OPTIONS: Record<AdminCouponScope, string> = {
  "all-products": "All products",
  category: "One category",
  "single-product": "One product",
};

export function couponToFormValues(coupon: AdminCouponRecord): CouponFormValues {
  return {
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    value: String(coupon.value),
    minimumSpend: String(coupon.minimumSpend),
    scope: coupon.scope,
    scopeTarget: coupon.scopeTarget ?? "",
    startsAt: coupon.startsAt.slice(0, 10),
    endsAt: coupon.endsAt.slice(0, 10),
    usageLimit: String(coupon.usageLimit),
  };
}

export function couponIdForCode(code: string, takenIds: string[]) {
  const suffix =
    code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "NEW";

  const first = `cpn-${suffix}`;
  if (!takenIds.includes(first)) return first;

  let offset = 2;
  while (takenIds.includes(`cpn-${suffix}-${offset}`)) offset += 1;

  return `cpn-${suffix}-${offset}`;
}

export function validateCouponForm(
  values: CouponFormValues,
  takenCodes: string[],
): CouponFormErrors {
  const errors: CouponFormErrors = {};
  const code = values.code.trim().toUpperCase();
  const value = Number(values.value);
  const minimumSpend = Number(values.minimumSpend);
  const usageLimit = Number(values.usageLimit);

  if (!code) {
    errors.code = "Enter a coupon code.";
  } else if (takenCodes.includes(code)) {
    errors.code = "Another coupon already uses this code.";
  }

  if (!values.description.trim()) errors.description = "Say what the coupon is for.";

  if (!Number.isFinite(value) || value <= 0) {
    errors.value = "Enter a discount above zero.";
  } else if (values.discountType === "percent" && value > 100) {
    errors.value = "A percentage discount cannot be more than 100.";
  }

  if (!Number.isFinite(minimumSpend) || minimumSpend < 0) {
    errors.minimumSpend = "The minimum spend must be zero or more.";
  }

  if (values.scope !== "all-products" && !values.scopeTarget) {
    errors.scopeTarget =
      values.scope === "category" ? "Choose a category." : "Choose a product.";
  }

  if (!values.startsAt) errors.startsAt = "Pick a start date.";
  if (!values.endsAt) errors.endsAt = "Pick an end date.";
  if (values.startsAt && values.endsAt && values.endsAt <= values.startsAt) {
    errors.endsAt = "The end date must be after the start date.";
  }

  if (!Number.isInteger(usageLimit) || usageLimit < 1) {
    errors.usageLimit = "Set a usage limit of one redemption or more.";
  }

  return errors;
}

export function couponFromForm(
  values: CouponFormValues,
  options: { existing?: AdminCouponRecord; takenIds: string[] },
): AdminCouponRecord {
  const code = values.code.trim().toUpperCase();

  return {
    id: options.existing?.id ?? couponIdForCode(code, options.takenIds),
    code,
    description: values.description.trim(),
    discountType: values.discountType,
    value: Number(values.value),
    minimumSpend: Number(values.minimumSpend),
    scope: values.scope,
    scopeTarget: values.scope === "all-products" ? undefined : values.scopeTarget,
    startsAt: `${values.startsAt}T00:00:00.000Z`,
    endsAt: `${values.endsAt}T23:59:00.000Z`,
    redemptions: options.existing?.redemptions ?? 0,
    usageLimit: Number(values.usageLimit),
    active: options.existing?.active ?? false,
  };
}

type CouponEditorProps = {
  categories: { id: string; name: string }[];
  existing: AdminCouponRecord | null;
  products: { id: string; name: string }[];
  takenCodes: string[];
  takenIds: string[];
  onCancel: () => void;
  onSave: (coupon: AdminCouponRecord) => void;
};

export function CouponEditor({
  categories,
  existing,
  products,
  takenCodes,
  takenIds,
  onCancel,
  onSave,
}: CouponEditorProps) {
  const [values, setValues] = useState<CouponFormValues>(() =>
    existing ? couponToFormValues(existing) : emptyCouponForm,
  );
  const [errors, setErrors] = useState<CouponFormErrors>({});

  function update(patch: Partial<CouponFormValues>) {
    setValues((current) => ({ ...current, ...patch }));
  }

  function changeScope(next: AdminCouponScope) {
    setValues((current) => ({
      ...current,
      scope: next,
      scopeTarget: current.scope === next ? current.scopeTarget : "",
    }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validateCouponForm(values, takenCodes);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    onSave(couponFromForm(values, { existing: existing ?? undefined, takenIds }));
  }

  const targets = values.scope === "category" ? categories : products;

  return (
    <Card>
      <h2 className="text-lg font-semibold text-foreground">
        {existing ? `Edit ${existing.code}` : "Add a coupon"}
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Saving records the coupon for management only. It is not applied at checkout, and
        {existing
          ? " redemptions stay as they are."
          : " new coupons start inactive with zero redemptions."}
        Dates cover whole days: the window starts at 00:00 and ends at 23:59, in UTC.
      </p>

      <form className="mt-5 grid gap-5" onSubmit={submit}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            error={errors.code}
            id="coupon-code"
            label="Code"
            onChange={(event) => update({ code: event.target.value })}
            placeholder="VERA10"
            required
            value={values.code}
          />
          <Input
            error={errors.usageLimit}
            id="coupon-usage-limit"
            label="Usage limit"
            min="1"
            onChange={(event) => update({ usageLimit: event.target.value })}
            step="1"
            type="number"
            value={values.usageLimit}
          />
        </div>

        <Textarea
          id="coupon-description"
          label="Internal note"
          onChange={(event) => update({ description: event.target.value })}
          value={values.description}
        />
        {errors.description && (
          <p className="-mt-3 text-sm text-danger">{errors.description}</p>
        )}

        <div className="grid gap-5 sm:grid-cols-3">
          <Select
            id="coupon-discount-type"
            label="Discount type"
            onChange={(event) =>
              update({
                discountType: event.target.value === "fixed" ? "fixed" : "percent",
              })
            }
            value={values.discountType}
          >
            <option value="percent">Percentage</option>
            <option value="fixed">Fixed amount</option>
          </Select>
          <Input
            error={errors.value}
            id="coupon-value"
            label={values.discountType === "percent" ? "Discount (%)" : "Discount (NGN)"}
            min="0"
            onChange={(event) => update({ value: event.target.value })}
            required
            step={values.discountType === "percent" ? "1" : "500"}
            type="number"
            value={values.value}
          />
          <Input
            error={errors.minimumSpend}
            id="coupon-minimum"
            label="Minimum spend (NGN)"
            min="0"
            onChange={(event) => update({ minimumSpend: event.target.value })}
            step="500"
            type="number"
            value={values.minimumSpend}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            id="coupon-scope"
            label="Scope"
            onChange={(event) => changeScope(event.target.value as AdminCouponScope)}
            value={values.scope}
          >
            {SCOPES.map((scope) => (
              <option key={scope} value={scope}>
                {SCOPE_OPTIONS[scope]}
              </option>
            ))}
          </Select>
          {values.scope !== "all-products" && (
            <div className="grid gap-1.5">
              <Select
                id="coupon-scope-target"
                label={values.scope === "category" ? "Category" : "Product"}
                onChange={(event) => update({ scopeTarget: event.target.value })}
                value={values.scopeTarget}
              >
                <option value="">Choose one</option>
                {targets.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </Select>
              {errors.scopeTarget && (
                <p className="text-sm text-danger">{errors.scopeTarget}</p>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            error={errors.startsAt}
            id="coupon-starts"
            label="Starts on"
            onChange={(event) => update({ startsAt: event.target.value })}
            type="date"
            value={values.startsAt}
          />
          <Input
            error={errors.endsAt}
            id="coupon-ends"
            label="Ends on"
            onChange={(event) => update({ endsAt: event.target.value })}
            type="date"
            value={values.endsAt}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit">{existing ? "Save coupon" : "Create coupon"}</Button>
          <Button onClick={onCancel} variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
