"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/admin/ui/Modal";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "secondary";
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      description={description}
      onClose={onCancel}
      open={open}
      size="md"
      title={title}
    >
      <div className="flex flex-wrap justify-end gap-3">
        <Button onClick={onCancel} variant="outline">
          {cancelLabel}
        </Button>
        <Button className="modal-autofocus" onClick={onConfirm} variant={tone}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
