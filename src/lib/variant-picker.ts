// Choosing a product's options (e.g. Colour and Size) from its real variants.
//
// The "lead" option (the one with photos, else the first) works like the
// colour row in fashion apps: a value is greyed out only when it is sold out
// in every combination, and picking it switches the other options to a
// combination that is in stock. The other options (e.g. Size) are greyed out
// when the chosen lead value doesn't come in them or they're sold out.

export type PickerVariant = {
  id: string;
  priceKobo: string;
  isDefault: boolean;
  availableQuantity: string;
  options: Record<string, string>;
};

export type PickerGroup = { name: string; values: string[] };
export type Selection = Record<string, string>;

const inStock = (variant: PickerVariant) => Number(variant.availableQuantity) > 0;

function matches(variant: PickerVariant, selection: Selection): boolean {
  return Object.entries(selection).every(([group, value]) => variant.options[group] === value);
}

/** The variant for exactly these choices, if that combination exists. */
export function variantFor<V extends PickerVariant>(variants: V[], selection: Selection): V | undefined {
  return variants.find((variant) => matches(variant, selection));
}

/** Starts on the default variant when it's in stock, else the first one in stock. */
export function initialSelection(groups: PickerGroup[], variants: PickerVariant[]): Selection {
  const start =
    variants.find((variant) => variant.isDefault && inStock(variant)) ??
    variants.find(inStock) ??
    variants.find((variant) => variant.isDefault) ??
    variants[0];
  return Object.fromEntries(
    groups.map((group) => [group.name, start?.options[group.name] ?? group.values[0] ?? ""]),
  );
}

export type ValueState = {
  /** In stock (see the rules at the top). */
  available: boolean;
  /** Can be picked: the combination exists, even if it's sold out (for "Tell me when it's back"). */
  exists: boolean;
  /** This value's price with the other current choices, else its lowest price. */
  priceKobo: number | null;
};

export function valueState(
  variants: PickerVariant[],
  selection: Selection,
  group: string,
  value: string,
  leadGroup: string,
): ValueState {
  const withValue = variants.filter((variant) => variant.options[group] === value);
  const others = Object.fromEntries(Object.entries(selection).filter(([name]) => name !== group));
  const exact = withValue.find((variant) => matches(variant, others));

  const available =
    group === leadGroup
      ? withValue.some(inStock)
      : withValue.some((variant) => inStock(variant) && matches(variant, others));

  const exists = group === leadGroup ? withValue.length > 0 : exact !== undefined;

  const prices = withValue.map((variant) => Number(variant.priceKobo));
  const priceKobo = exact ? Number(exact.priceKobo) : prices.length > 0 ? Math.min(...prices) : null;
  return { available, exists, priceKobo };
}

/**
 * The choices after picking `value`. Picking the lead option (e.g. a colour)
 * whose combination isn't in stock moves the others to the closest in-stock
 * combination; any other option (e.g. a sold-out size) is kept as chosen.
 */
export function choose(
  variants: PickerVariant[],
  selection: Selection,
  group: string,
  value: string,
  leadGroup?: string,
): Selection {
  const next = { ...selection, [group]: value };
  const exact = variantFor(variants, next);
  if (exact && (inStock(exact) || (leadGroup !== undefined && group !== leadGroup))) return next;

  const candidates = variants.filter((variant) => variant.options[group] === value && inStock(variant));
  if (candidates.length === 0) return next;
  const kept = (variant: PickerVariant) =>
    Object.entries(selection).filter(([name, chosen]) => name !== group && variant.options[name] === chosen).length;
  const best = candidates.reduce((top, variant) => (kept(variant) > kept(top) ? variant : top));
  return { ...next, ...best.options };
}

/** True when the values of a group don't all cost the same. */
export function pricesDiffer(variants: PickerVariant[], group: string): boolean {
  const lowest = new Map<string, number>();
  for (const variant of variants) {
    const value = variant.options[group];
    if (value === undefined) continue;
    const price = Number(variant.priceKobo);
    lowest.set(value, Math.min(price, lowest.get(value) ?? Infinity));
  }
  return new Set(lowest.values()).size > 1;
}
