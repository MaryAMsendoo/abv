// The photo-card product editor: each photo can be a colour (or style) with
// its own note, price and units per size. This turns the cards into what the
// API saves (PUT /admin/products/:id/stock-grid) and back.
//
// Rules:
//   - A photo with a colour name is that colour. Photos with the same name
//     (any capitals) are one colour; the first of them holds its details.
//   - A photo without a name is a general photo, shown for every colour.
//   - With no names at all, the product has no colours: the first photo's
//     units are the product's stock.
//   - The first colour sells at the main price; others use their own price,
//     or the main price when left empty.

export type PhotoDetails = {
  /** Colour or style name; empty means a general photo. */
  colour: string;
  note: string;
  /** Naira as typed; empty means the main price. */
  price: string;
  /** Units per size (or under "" when the product has no sizes), as typed. */
  units: Record<string, string>;
};

export const emptyPhotoDetails = (): PhotoDetails => ({ colour: "", note: "", price: "", units: {} });

export type StockGrid = {
  colours: Array<{ name: string; note: string; priceKobo: string | null }>;
  sizes: string[];
  units: Array<{ colour: string | null; size: string | null; onHand: number }>;
};

export type PhotoForGrid = { id: string; details: PhotoDetails };

const norm = (text: string) => text.trim().toLocaleLowerCase();

/** Size presets for the size picker. */
export const SIZE_PRESETS: Array<{ label: string; sizes: string[] }> = [
  { label: "Shoes (EU 36–46)", sizes: ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46"] },
  { label: "Shoes (UK 3–12)", sizes: ["3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] },
  { label: "Clothing (XS–XXL)", sizes: ["XS", "S", "M", "L", "XL", "XXL"] },
];

/** "38-42" or "38 to 42" -> 38, 39, 40, 41, 42 ("5-7.5" goes in half sizes); other text stays as typed. */
export function expandSizeRange(token: string): string[] {
  const match = /^(\d+(?:\.5)?)\s*(?:-|–|to)\s*(\d+(?:\.5)?)$/i.exec(token.trim());
  if (!match) return [token.trim()];
  const start = Number(match[1]);
  const end = Number(match[2]);
  const step = Number.isInteger(start) && Number.isInteger(end) ? 1 : 0.5;
  if (!(end > start) || (end - start) / step > 40) return [token.trim()];
  const sizes: string[] = [];
  for (let size = start; size <= end + 1e-9; size += step) sizes.push(String(size));
  return sizes;
}

/** Sizes separated by commas; ranges like 38-42 are filled in. */
export function parseSizes(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(",")
    .flatMap((part) => expandSizeRange(part))
    .map((size) => size.trim())
    .filter((size) => size && !seen.has(norm(size)) && seen.add(norm(size)));
}

/** For each photo: its colour's first photo (the one holding the details), or null for general photos. */
export function colourLeads(photos: PhotoForGrid[]): Map<string, string | null> {
  const firstByName = new Map<string, string>();
  const lead = new Map<string, string | null>();
  for (const photo of photos) {
    const name = norm(photo.details.colour);
    if (!name) {
      lead.set(photo.id, null);
      continue;
    }
    if (!firstByName.has(name)) firstByName.set(name, photo.id);
    lead.set(photo.id, firstByName.get(name)!);
  }
  return lead;
}

function wholeUnits(text: string | undefined): number | null {
  const value = (text ?? "").replace(/,/g, "").trim();
  if (value === "") return 0;
  return /^\d+$/.test(value) ? Number(value) : null;
}

/** Builds the save, or explains what to fix. */
export function buildStockGrid(
  photos: PhotoForGrid[],
  sizes: string[],
  mainPriceNaira: string,
): { grid: StockGrid; problem: null } | { grid: null; problem: string } {
  if (photos.length === 0) return { grid: null, problem: "Add at least one photo." };
  const named = photos.filter((photo) => photo.details.colour.trim());
  const sizeKeys = sizes.length ? sizes : [""];

  const unitsFor = (details: PhotoDetails, colour: string | null) => {
    const entries: StockGrid["units"] = [];
    for (const size of sizeKeys) {
      const onHand = wholeUnits(details.units[size]);
      if (onHand === null) return { entries: null, bad: size };
      entries.push({ colour, size: size || null, onHand });
    }
    return { entries, bad: null };
  };

  if (named.length === 0) {
    const { entries, bad } = unitsFor(photos[0]!.details, null);
    if (!entries) return { grid: null, problem: `Units must be whole numbers${bad ? ` (size ${bad})` : ""}.` };
    return { grid: { colours: [], sizes, units: entries }, problem: null };
  }

  if (!photos[0]!.details.colour.trim()) {
    return {
      grid: null,
      problem: "Give the first photo a colour name too (for example Black), since other photos have one.",
    };
  }

  const leads = colourLeads(photos);
  const colours: StockGrid["colours"] = [];
  const units: StockGrid["units"] = [];
  for (const photo of photos) {
    if (leads.get(photo.id) !== photo.id) continue;
    const { colour, note, price } = photo.details;
    const name = colour.trim();
    let priceKobo: string | null = null;
    if (colours.length > 0 && price.trim()) {
      const naira = Number(price.replace(/,/g, ""));
      if (!(naira > 0)) return { grid: null, problem: `Check the price for ${name}: above zero, or leave it empty.` };
      priceKobo = String(Math.round(naira * 100));
      if (Number(mainPriceNaira) > 0 && priceKobo === String(Math.round(Number(mainPriceNaira) * 100))) priceKobo = null;
    }
    colours.push({ name, note: note.trim(), priceKobo });
    const { entries, bad } = unitsFor(photo.details, name);
    if (!entries) return { grid: null, problem: `${name}: units must be whole numbers${bad ? ` (size ${bad})` : ""}.` };
    units.push(...entries);
  }
  return { grid: { colours, sizes, units }, problem: null };
}

/** Total units across the grid, for the summary line. */
export function totalUnits(grid: StockGrid): number {
  return grid.units.reduce((sum, entry) => sum + entry.onHand, 0);
}
