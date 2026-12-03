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
  return (await drawLabelCanvas(item, wMm, hMm, PX_PER_MM)).toDataURL("image/png");
}

/**
 * Draws one label on a canvas at `pxPerMm` (8 for a 203 dpi printer).
 * `maxWidthPx` caps the width at the print head (a B1 prints 48 mm across).
 */
async function drawLabelCanvas(item: PictureLabel, wMm: number, hMm: number, pxPerMm: number, maxWidthPx?: number): Promise<HTMLCanvasElement> {
  const PX_PER_MM = pxPerMm;
  const bwip = await import("bwip-js/browser");
  const W = Math.min(Math.round(wMm * PX_PER_MM), maxWidthPx ?? Infinity);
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

  // Barcode of the item's code. Every bar is a whole number of dots wide (as
  // wide as fits), so the printer reproduces it exactly and scanners read it.
  const codeSize = Math.round(Math.max(nameSize * 0.75, 1.6 * PX_PER_MM));
  const barcode = document.createElement("canvas");
  bwip.toCanvas(barcode, { bcid: "code128", text: item.sku, scale: 1, height: 10, includetext: false, paddingwidth: 0, paddingheight: 0 });
  const modules = barcode.width;
  const moduleWidth = Math.max(1, Math.floor(inner / modules));
  const barWidth = Math.min(modules * moduleWidth, inner);
  const barTop = y + Math.round(0.4 * PX_PER_MM);
  const barHeight = Math.max(H - barTop - pad - codeSize - Math.round(0.3 * PX_PER_MM), Math.round(4 * PX_PER_MM));
  context.imageSmoothingEnabled = false;
  context.drawImage(barcode, Math.round((W - barWidth) / 2), barTop, barWidth, barHeight);

  context.font = `${codeSize}px Arial, Helvetica, sans-serif`;
  context.textAlign = "center";
  context.fillText(item.sku, W / 2, H - pad - codeSize);
  return canvas;
}

// ---------------------------------------------------------------------------
// Printing straight to a NIIMBOT over Bluetooth (Chrome on Android or a computer).

type NiimbotLib = typeof import("@mmote/niimbluelib");
type NiimbotClient = InstanceType<NiimbotLib["NiimbotBluetoothClient"]>;
type Printer = { client: NiimbotClient; name: string; task: string; dpi: number; headPx: number; direction: "left" | "top" };

// One connection for the whole page visit (connecting asks the user to pick the printer).
let connected: Printer | null = null;

function bluetoothAvailable(): boolean {
  return typeof navigator !== "undefined" && "bluetooth" in navigator;
}

async function connectPrinter(): Promise<Printer> {
  const lib = await import("@mmote/niimbluelib");
  if (connected?.client.isConnected()) return connected;
  const client = new lib.NiimbotBluetoothClient();
  const info = await client.connect();
  const meta = client.getModelMetadata();
  connected = {
    client,
    name: info.deviceName ?? meta?.model ?? "NIIMBOT",
    // B1 when the printer doesn't say; the B1 series all use the B1 print task.
    task: client.getPrintTaskType() ?? "B1",
    dpi: meta?.dpi ?? 203,
    headPx: meta?.printheadPixels ?? 384,
    direction: (meta?.printDirection as "left" | "top" | undefined) ?? "top",
  };
  client.on("disconnect", () => {
    connected = null;
  });
  return connected;
}

/** Prints each label with its number of copies. */
async function printLabels(
  printer: Printer,
  items: PictureLabel[],
  size: { w: number; h: number },
  density: number,
  onProgress: (text: string) => void,
): Promise<void> {
  const lib = await import("@mmote/niimbluelib");
  const pxPerMm = printer.dpi / 25.4;
  for (const [index, item] of items.entries()) {
    if (item.copies < 1) continue;
    onProgress(`Printing ${index + 1} of ${items.length}: ${item.productName} × ${item.copies}`);
    const canvas = await drawLabelCanvas(item, size.w, size.h, pxPerMm, printer.headPx);
    const encoded = lib.ImageEncoder.encodeCanvas(canvas, lib.PageColorType.SingleColor, printer.direction);
    const task = printer.client.protocol.newPrintTask(printer.task as Parameters<NiimbotClient["protocol"]["newPrintTask"]>[0], {
      totalPages: item.copies,
      density,
      labelType: lib.LabelType.WithGaps,
      statusPollIntervalMs: 100,
      statusTimeoutMs: 8_000,
    });
    try {
      await task.printInit();
      await task.printPage(encoded, item.copies);
      await task.waitForPageFinished();
      await task.waitForFinished();
    } finally {
      await task.printEnd();
    }
  }
}

/** Connect to the NIIMBOT and print every label in one go. */
function DirectPrint({ items, size, onPrinted }: { items: PictureLabel[]; size: { w: number; h: number }; onPrinted?: () => void }) {
  const toast = useToast();
  const [printer, setPrinter] = useState<Printer | null>(connected);
  const [busy, setBusy] = useState<"connecting" | "printing" | null>(null);
  const [progress, setProgress] = useState("");
  const [density, setDensity] = useState(3);
  const total = items.reduce((sum, item) => sum + item.copies, 0);

  if (!bluetoothAvailable()) {
    return (
      <p className="rounded-md bg-surface px-3 py-2 text-xs leading-5 text-muted">
        Printing straight to the NIIMBOT works in <strong className="text-foreground">Chrome on Android</strong> (or on a computer). On this
        browser, use Share or Save below.
      </p>
    );
  }

  async function connect() {
    setBusy("connecting");
    try {
      const next = await connectPrinter();
      setPrinter(next);
      toast(`Connected to ${next.name}.`, { tone: "success", title: "Printer" });
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      if (!/cancel|chosen/i.test(text)) toast(`Couldn't connect: ${text}. Is the printer on, with Bluetooth on the phone?`, { tone: "error", title: "Printer" });
    } finally {
      setBusy(null);
    }
  }

  async function print() {
    if (!printer) return;
    setBusy("printing");
    try {
      await printLabels(printer, items, size, density, setProgress);
      toast(`${total} label${total === 1 ? "" : "s"} printed.`, { tone: "success", title: "Printer" });
      setProgress("");
      onPrinted?.();
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      toast(`Printing stopped: ${text}`, { tone: "error", title: "Printer" });
      setProgress("");
      if (!printer.client.isConnected()) setPrinter(null);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-3 rounded-md border border-brand-copper/30 bg-brand-copper/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Print straight to the NIIMBOT</p>
        {printer && <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">Connected: {printer.name}</span>}
      </div>
      {!printer ? (
        <>
          <p className="text-xs leading-5 text-muted">Turn the printer on, then tap Connect and pick it from the list (B1 series).</p>
          <Button disabled={busy !== null} onClick={() => void connect()} variant="secondary">
            {busy === "connecting" ? "Connecting…" : "Connect printer"}
          </Button>
        </>
      ) : (
        <>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Darkness</span>
            <select
              className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
              onChange={(event) => setDensity(Number(event.target.value))}
              value={density}
            >
              {[1, 2, 3, 4, 5].map((level) => (
                <option key={level} value={level}>{level}{level === 3 ? " (normal)" : ""}</option>
              ))}
            </select>
          </label>
          <Button disabled={busy !== null || total === 0} onClick={() => void print()} variant="secondary">
            {busy === "printing" ? "Printing…" : `Print ${total} label${total === 1 ? "" : "s"}`}
          </Button>
          {progress && <p className="text-xs text-muted" role="status">{progress}</p>}
        </>
      )}
    </div>
  );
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
export function NiimbotLabels({ items, size, onPrinted }: { items: PictureLabel[]; size: { w: number; h: number }; onPrinted?: () => void }) {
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
      <DirectPrint items={items} onPrinted={onPrinted} size={size} />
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
