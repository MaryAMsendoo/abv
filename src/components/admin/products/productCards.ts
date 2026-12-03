// Loads a saved product into the photo-card editor, and saves it back.
import { draftsFromImages, type ProductImageDraft } from "@/components/admin/products/ProductImagesEditor";
import { buildStockGrid, emptyPhotoDetails, type StockGrid } from "@/lib/photo-stock";
import { replaceProductImages, saveProductStockGrid, type AdminProductDetail } from "@/services/catalogApi";

export type ProductCards = {
  photos: ProductImageDraft[];
  sizes: string[];
  colourGroup: string | null;
  sizeGroup: string | null;
  /** Colours that exist but have no photo: saving without one switches them off. */
  coloursWithoutPhoto: string[];
};

const isSizeGroup = (name: string) => /size/i.test(name);

/**
 * The cards for a product, or null when its options don't fit the cards
 * (more than one non-size option, or more than one size option). Those
 * products keep the full options screen.
 */
export function cardsFromProduct(product: AdminProductDetail): ProductCards | null {
  const sizeGroups = product.optionGroups.filter((group) => isSizeGroup(group.name));
  const otherGroups = product.optionGroups.filter((group) => !isSizeGroup(group.name));
  if (sizeGroups.length > 1 || otherGroups.length > 1) return null;
  const colourGroup = otherGroups[0] ?? null;
  const sizeGroup = sizeGroups[0] ?? null;
  const sizes = sizeGroup ? [...sizeGroup.values] : [];
  const active = product.variants.filter((variant) => variant.isActive !== false);
  const base = Number(product.basePriceKobo);

  const unitsFor = (colour: string | null): Record<string, string> => {
    const units: Record<string, string> = {};
    for (const size of sizes.length ? sizes : [""]) {
      const variant = active.find(
        (item) =>
          (colourGroup === null || item.options[colourGroup.name] === colour) &&
          (sizeGroup === null || item.options[sizeGroup.name] === size),
      );
      units[size] = variant ? String(variant.inventory?.onHand ?? 0) : "";
    }
    return units;
  };

  const drafts = draftsFromImages(product.images);
  const seen = new Set<string>();
  const photos = drafts.map((draft, index) => {
    const colour =
      colourGroup && draft.option?.group === colourGroup.name ? draft.option.value : "";
    const details = { ...emptyPhotoDetails(), colour };
    if (colourGroup && colour && !seen.has(colour)) {
      seen.add(colour);
      const variant = active.find((item) => item.options[colourGroup.name] === colour);
      const override = variant?.priceOverrideKobo ? Number(variant.priceOverrideKobo) : null;
      details.note = colourGroup.notes?.[colour] ?? "";
      details.price = override !== null && override !== base ? String(override / 100) : "";
      details.units = unitsFor(colour);
    } else if (!colourGroup && index === 0) {
      details.units = unitsFor(null);
    }
    return { ...draft, details };
  });

  return {
    photos,
    sizes,
    colourGroup: colourGroup?.name ?? null,
    sizeGroup: sizeGroup?.name ?? null,
    coloursWithoutPhoto: colourGroup ? colourGroup.values.filter((value) => !seen.has(value)) : [],
  };
}

/** Saves the cards: colours, sizes, prices, notes and stock, then the photos and their links. */
export async function saveCards(
  productId: string,
  cards: ProductCards,
  photos: ProductImageDraft[],
  sizes: string[],
  mainPrice: string,
): Promise<{ kept: number; added: number; switchedOff: number; waitingApproval?: number }> {
  const ready = photos.filter((photo) => photo.status === "ready");
  const built = buildStockGrid(
    ready.map((photo) => ({ id: photo.id, details: photo.details ?? emptyPhotoDetails() })),
    sizes,
    mainPrice,
  );
  if (built.grid === null) throw new Error(built.problem);
  const grid: StockGrid = built.grid;
  const colourGroup = cards.colourGroup ?? "Colour";
  const summary = await saveProductStockGrid(productId, {
    ...grid,
    colourGroup,
    ...(cards.sizeGroup ? { sizeGroup: cards.sizeGroup } : {}),
  });
  await replaceProductImages(
    productId,
    ready.map((photo) => {
      const name = photo.details?.colour.trim().toLocaleLowerCase();
      const colour = grid.colours.find((entry) => entry.name.toLocaleLowerCase() === name);
      return {
        url: photo.url,
        altText: photo.altText.trim(),
        option: colour ? { group: colourGroup, value: colour.name } : null,
      };
    }),
  );
  return summary;
}
