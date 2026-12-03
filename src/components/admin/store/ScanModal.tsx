"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";

type Detector = { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> };
type DetectorClass = {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats?: () => Promise<string[]>;
};

const FORMATS = ["code_128", "ean_13", "ean_8", "upc_a", "upc_e", "code_39", "qr_code"];

/**
 * Scans barcodes with the phone or tablet camera. Uses the browser's own
 * barcode reader where there is one (Android Chrome), and a small library
 * otherwise (iPhone Safari). A USB scanner or typing the code works too.
 * With `continuous`, it stays open for the next item (receiving a delivery).
 */
export function ScanModal({
  open,
  onClose,
  onDetected,
  title = "Scan a barcode",
  continuous = false,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
  title?: string;
  continuous?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"starting" | "scanning" | "error">("starting");
  const [error, setError] = useState("");
  const [typed, setTyped] = useState("");
  const [last, setLast] = useState("");
  // The latest callbacks, without restarting the camera when they change.
  const handlers = useRef({ onDetected, onClose, continuous });
  handlers.current = { onDetected, onClose, continuous };

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let stopLoop: (() => void) | null = null;
    const seen = new Map<string, number>();
    setStatus("starting");
    setError("");
    setLast("");

    function found(raw: string) {
      const code = raw.trim();
      if (!code || stopped) return;
      // The same code is read many times a second; take it once.
      const now = Date.now();
      if (now - (seen.get(code) ?? 0) < 2000) return;
      seen.set(code, now);
      navigator.vibrate?.(60);
      setLast(code);
      handlers.current.onDetected(code);
      if (!handlers.current.continuous) handlers.current.onClose();
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("This browser can't use the camera here. Type the code below, or use a USB scanner.");
      }
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (stopped || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play();

      const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      const supported = Native ? await Native.getSupportedFormats?.().catch(() => []) : [];
      if (Native && supported?.includes("code_128")) {
        const detector = new Native({ formats: FORMATS.filter((format) => supported.includes(format)) });
        const timer = window.setInterval(async () => {
          if (!video.current || video.current.readyState < 2) return;
          try {
            const codes = await detector.detect(video.current);
            if (codes[0]) found(codes[0].rawValue);
          } catch {
            // A frame that couldn't be read; try the next one.
          }
        }, 250);
        stopLoop = () => window.clearInterval(timer);
      } else {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoElement(video.current, (result) => {
          if (result) found(result.getText());
        });
        stopLoop = () => controls.stop();
      }
      if (!stopped) setStatus("scanning");
    }

    start().catch((startError: unknown) => {
      if (stopped) return;
      const name = startError instanceof Error ? startError.name : "";
      setError(
        name === "NotAllowedError"
          ? "Camera access was blocked. Allow the camera for this site in the browser settings, or type the code below."
          : name === "NotFoundError"
            ? "No camera was found on this device. Type the code below, or use a USB scanner."
            : startError instanceof Error
              ? startError.message
              : "The camera couldn't start.",
      );
      setStatus("error");
    });

    return () => {
      stopped = true;
      stopLoop?.();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [open]);

  function submitTyped() {
    const code = typed.trim();
    if (!code) return;
    setTyped("");
    setLast(code);
    onDetected(code);
    if (!continuous) onClose();
  }

  return (
    <Modal
      description="Point the camera at the barcode on the label or tag."
      footer={
        <div className="flex justify-end">
          <Button onClick={onClose} variant="outline">{continuous ? "Done" : "Cancel"}</Button>
        </div>
      }
      onClose={onClose}
      open={open}
      size="md"
      title={title}
    >
      <div className="grid gap-4">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-black">
          <video className="size-full object-cover" muted playsInline ref={video} />
          {status === "scanning" && (
            <div aria-hidden className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.9)]" />
          )}
          {status !== "scanning" && (
            <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/85">
              {status === "starting" ? "Starting the camera…" : error}
            </p>
          )}
        </div>
        {last && (
          <p className="rounded-md bg-surface px-3 py-2 text-sm" role="status">
            Read: <strong className="font-mono">{last}</strong>
          </p>
        )}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submitTyped();
          }}
        >
          <label className="sr-only" htmlFor="scan-typed">Or type the code</label>
          <input
            className="min-h-11 flex-1 rounded-md border border-border bg-surface px-3 text-sm"
            id="scan-typed"
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Or type the code"
            value={typed}
          />
          <Button disabled={!typed.trim()} type="submit" variant="outline">Add</Button>
        </form>
      </div>
    </Modal>
  );
}
