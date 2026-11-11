"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { formatNaira } from "@/lib/currency";
import {
  fetchAdminDeliveryZones,
  updateAdminDeliveryRate,
  type AdminDeliveryZone,
} from "@/services/adminDeliveryApi";

import { useToast } from "@/components/ui/Toast";
function feeError(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Enter a delivery fee, or 0 for free delivery.";
  if (!/^\d+$/.test(trimmed)) return "Enter a whole-naira amount using digits only.";

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || !Number.isSafeInteger(parsed * 100)) {
    return "Enter a whole-naira amount using digits only.";
  }
  if (parsed < 0) return "The delivery fee cannot be negative.";
  return "";
}

function toNaira(feeKobo: string): string {
  return String(Number(feeKobo) / 100);
}

export function DeliverySettings() {
  const toast = useToast();
  const [zones, setZones] = useState<AdminDeliveryZone[]>([]);
  const [fees, setFees] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingZoneId, setSavingZoneId] = useState<string | null>(null);
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});

  const loadZones = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await fetchAdminDeliveryZones();
      setZones(result);
      setFees(
        Object.fromEntries(
          result.map((zone) => [
            zone.id,
            zone.isActive ? toNaira(zone.feeKobo) : "",
          ]),
        ),
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load delivery rates.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  async function saveRate(
    event: React.FormEvent<HTMLFormElement>,
    zone: AdminDeliveryZone,
  ) {
    event.preventDefault();
    const fee = fees[zone.id] ?? "";
    const error = feeError(fee);
    if (error) {
      setSaveErrors((current) => ({ ...current, [zone.id]: error }));
      return;
    }

    setSavingZoneId(zone.id);
    setSaveErrors((current) => ({ ...current, [zone.id]: "" }));
    try {
      const updated = await updateAdminDeliveryRate(
        zone.id,
        String(Number(fee.trim()) * 100),
      );
      setZones((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setFees((current) => ({ ...current, [zone.id]: toNaira(updated.feeKobo) }));
      toast(`Delivery to ${zone.state} saved.`, { tone: "success" });
    } catch (saveError) {
      setSaveErrors((current) => ({
        ...current,
        [zone.id]:
          saveError instanceof Error ? saveError.message : "Could not save this delivery rate.",
      }));
    } finally {
      setSavingZoneId(null);
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Delivery rates by state</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Set or update the delivery fee charged at checkout. Saved changes apply to new orders;
            existing orders keep their recorded fee.
          </p>
        </div>
      </div>

      {loadError && (
        <div className="mt-5 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
          <p>{loadError}</p>
          <Button className="mt-3" onClick={() => void loadZones()} variant="outline">
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <p className="mt-5 text-sm text-muted" role="status">Loading delivery rates...</p>
      ) : !loadError && (
        <div className="mt-5 divide-y divide-border">
          {zones.map((zone) => {
            const fee = fees[zone.id] ?? "";
            const error = feeError(fee);
            const currentFee = zone.isActive ? toNaira(zone.feeKobo) : "";
            const dirty = fee.trim() !== currentFee;
            const saveError = saveErrors[zone.id];

            return (
              <form
                className="grid gap-3 py-4 sm:grid-cols-[minmax(9rem,1fr)_minmax(10rem,1fr)_auto] sm:items-end"
                key={zone.id}
                onSubmit={(event) => void saveRate(event, zone)}
              >
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-foreground">{zone.state}</h3>
                  <Badge tone={zone.isActive ? "success" : "warning"}>
                    {zone.isActive ? "Configured" : "Not configured"}
                  </Badge>
                </div>
                <Input
                  error={saveError || (dirty ? error || undefined : undefined)}
                  id={`delivery-fee-${zone.id}`}
                  type="number"
                  label="Delivery fee (NGN)"
                  onChange={(event) =>
                    setFees((current) => ({ ...current, [zone.id]: event.target.value }))
                  }
                  required
                  value={fee}
                />
                <div className="flex items-center gap-3">
                  {zone.isActive && (
                    <span className="text-sm text-muted">
                      Current: {formatNaira(Number(zone.feeKobo) / 100)}
                    </span>
                  )}
                  <Button
                    disabled={!dirty || Boolean(error) || savingZoneId === zone.id}
                    type="submit"
                  >
                    {savingZoneId === zone.id ? "Saving..." : zone.isActive ? "Save rate" : "Set rate"}
                  </Button>
                </div>
              </form>
            );
          })}
        </div>
      )}
    </Card>
  );
}
