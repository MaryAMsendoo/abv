"use client";

// Shows an uploaded bank transfer receipt inside the page, scaled to fit the
// screen (a large photo opened on its own made phones scroll sideways).
import { Modal } from "@/components/admin/ui/Modal";

export function ReceiptViewer({ url, title, onClose }: { url: string | null; title: string; onClose: () => void }) {
  return (
    <Modal onClose={onClose} open={Boolean(url)} size="xl" title={title}>
      {url && (
        <div className="grid gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a private, short-lived link to the uploaded receipt */}
          <img
            alt={title}
            className="mx-auto block h-auto max-h-[70vh] w-auto max-w-full rounded-md border border-border object-contain"
            src={url}
          />
          <a className="justify-self-start text-sm font-semibold text-brand-copper" href={url} rel="noreferrer" target="_blank">
            Open full size
          </a>
        </div>
      )}
    </Modal>
  );
}
