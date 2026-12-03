"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export type PictureLabel = { variantId: string; productName: string; options: string; sku: string; copies: number };

/** Label sizes of common NIIMBOT rolls, width × height in mm. */
export const LABEL_SIZES: Array<{ id: string; w: number; h: number; label: string }> = [
  { id: "50x30", w: 50, h: 30, label: "50 × 30 mm" },
  { id: "40x30", w: 40, h: 30, label: "40 × 30 mm" },
  { id: "50x20", w: 50, h: 20, label: "50 × 20 mm" },
  { id: "40x20", w: 40, h: 20, label: "40 × 20 mm" },
  { id: "30x20", w: 30, h: 20, label: "30 × 20 mm" },
  { id: "30x15", w: 30, h: 15, label: "30 × 15 mm" },
];

// About 300 dpi: sharp after the printer scales it to its own 203 dpi.
const PX_PER_MM = 12;

let logoPromise: Promise<HTMLCanvasElement | null> | null = null;
/**
 * The logo in solid black on white: label printers print one colour, so the
 * gold would otherwise come out as faint grey dots.
 */
function loadLogo(): Promise<HTMLCanvasElement | null> {
  logoPromise ??= new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = pixels.data;
      // The round monogram is gold on dark: there the gold prints white (the
      // "A" shows through). Elsewhere (the word "Attractions") gold prints black.
      const monogramWidth = canvas.height;
      for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % canvas.width;
        const light = data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114;
        const visible = data[i + 3]! > 60;
        const dark = visible && light < 90;
        const gold = visible && light >= 90 && light < 235;
        const ink = dark || (gold && x >= monogramWidth);
        data[i] = data[i + 1] = data[i + 2] = ink ? 0 : 255;
        data[i + 3] = 255;
      }
      context.putImageData(pixels, 0, 0);
      resolve(canvas);
    };
    image.onerror = () => resolve(null);
    image.src = "/assets/abv-logo.png";
  });
  return logoPromise;
}

function fit(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** Draws one label (no price) as a PNG data URL at the exact label size. */
async function drawLabel(item: PictureLabel, wMm: number, hMm: number): Promise<string> {
  const bwip = await import("bwip-js/browser");
  const W = Math.round(wMm * PX_PER_MM);
  const H = Math.round(hMm * PX_PER_MM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, W, H);
  context.fillStyle = "#000000";

  const pad = Math.round(1.5 * PX_PER_MM);
  const inner = W - pad * 2;
  const roomy = hMm >= 25; // room for the logo and the colour/size line
  let y = pad;

  if (roomy) {
    const logo = await loadLogo();
    if (logo) {
      const logoH = Math.round(H * 0.15);
      const logoW = Math.round((logo.width / logo.height) * logoH);
      context.drawImage(logo, pad, y, logoW, logoH);
      y += logoH + Math.round(0.6 * PX_PER_MM);
    }
  }

  const nameSize = Math.round(Math.min(H * (roomy ? 0.1 : 0.14), 3.2 * PX_PER_MM));
  context.font = `bold ${nameSize}px Arial, Helvetica, sans-serif`;
  context.textBaseline = "top";
  context.fillText(fit(context, item.productName, inner), pad, y);
  y += Math.round(nameSize * 1.15);

  if (item.options && hMm >= 20) {
    const optionSize = Math.round(nameSize * 0.85);
    context.font = `${optionSize}px Arial, Helvetica, sans-serif`;
    context.fillText(fit(context, item.options, inner), pad, y);
    y += Math.round(optionSize * 1.2);
  }

  // Barcode of the item's code, stretched to the label width, bars kept crisp.
  const codeSize = Math.round(Math.max(nameSize * 0.75, 1.6 * PX_PER_MM));
  const barcode = document.createElement("canvas");
  bwip.toCanvas(barcode, { bcid: "code128", text: item.sku, scale: 4, height: 10, includetext: false, paddingwidth: 0, paddingheight: 0 });
  const barTop = y + Math.round(0.4 * PX_PER_MM);
  const barHeight = H - barTop - pad - codeSize - Math.round(0.3 * PX_PER_MM);
  context.imageSmoothingEnabled = false;
  context.drawImage(barcode, pad, barTop, inner, Math.max(barHeight, Math.round(4 * PX_PER_MM)));

  context.font = `${codeSize}px Arial, Helvetica, sans-serif`;
  context.textAlign = "center";
  context.fillText(item.sku, W / 2, H - pad - codeSize);
  return canvas.toDataURL("image/png");
}

async function pngFile(dataUrl: string, name: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], name, { type: "image/png" });
}

function saveFile(dataUrl: string, name: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}

/**
 * Labels as pictures for a NIIMBOT (or any label printer app): one picture
 * per item at the roll's exact size, to share or save into the app and print
 * with the number of copies shown.
 */
export function NiimbotLabels({ items, size }: { items: PictureLabel[]; size: { w: number; h: number } }) {
  const toast = useToast();
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const canShare = typeof navigator !== "undefined" && typeof navigator.canShare === "function";

  useEffect(() => {
    let active = true;
    (async () => {
      const next: Record<string, string> = {};
      for (const item of items) next[item.variantId] = await drawLabel(item, size.w, size.h);
      if (active) setPictures(next);
    })().catch(() => toast("The labels couldn't be drawn.", { tone: "error" }));
    return () => {
      active = false;
    };
    // Redraw when the items, their codes or the size change (not the copies).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((item) => item.variantId + item.sku).join(","), size.w, size.h]);

  const fileName = (item: PictureLabel) => `label-${item.sku}-${size.w}x${size.h}mm.png`;

  async function share(item: PictureLabel) {
    const picture = pictures[item.variantId];
    if (!picture) return;
    const file = await pngFile(picture, fileName(item));
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${item.productName} label` });
      } catch {
        // Closed the share sheet: nothing to do.
      }
    } else {
      saveFile(picture, fileName(item));
    }
  }

  async function saveAll() {
    for (const item of items) {
      const picture = pictures[item.variantId];
      if (picture) saveFile(picture, fileName(item));
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }

  if (items.length === 0) return null;
  return (
    <div className="grid gap-4">
      <ul className="grid gap-3">
        {items.map((item) => (
          <li className="grid gap-2 rounded-md border border-border p-3" key={item.variantId}>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-medium">{item.productName}</p>
              <p className="shrink-0 rounded-full bg-brand-copper/10 px-2.5 py-0.5 text-xs font-semibold text-brand-copper">
                Print {item.copies} cop{item.copies === 1 ? "y" : "ies"}
              </p>
            </div>
            {pictures[item.variantId] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt={`Label for ${item.productName}`}
                className="w-full max-w-64 justify-self-center rounded border border-border bg-white"
                src={pictures[item.variantId]}
              />
            ) : (
              <div aria-busy className="h-24 animate-pulse rounded bg-border/60" />
            )}
            <div className="grid grid-cols-2 gap-2">
              {canShare && (
                <Button className="min-h-10" disabled={!pictures[item.variantId]} onClick={() => void share(item)} variant="secondary">
                  Share to app
                </Button>
              )}
              <Button
                className={`min-h-10 ${canShare ? "" : "col-span-2"}`}
                disabled={!pictures[item.variantId]}
                onClick={() => saveFile(pictures[item.variantId]!, fileName(item))}
                variant="outline"
              >
                Save picture
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <Button onClick={() => void saveAll()} variant="outline">
          Save all {items.length} pictures
        </Button>
      )}
    </div>
  );
}
