"use client";
import { useState } from "react";
import useSWR from "swr";
import { ExternalLink, PackageCheck, RefreshCw, Truck } from "lucide-react";
import type { Shipment } from "@/src/lib/operations-api";
import {
  bookSteadfast,
  isSteadfast,
  steadfastSummary,
  trackSteadfast,
} from "@/src/lib/steadfast";
import { formatPrice } from "@/src/lib/utils";
import { ErrorMessage, buttonClass, secondaryClass } from "./shared";

/**
 * Steadfast Courier on the order page: book the parcel in one click, then
 * follow it live. Tracking refreshes every minute while the page is open and
 * every status change is saved onto the shipment (and the order).
 */
export function SteadfastPanel({
  orderId,
  orderStatus,
  shipment,
  canManage,
  dueOnDelivery,
  onChanged,
}: {
  orderId: string;
  orderStatus: string;
  shipment: Shipment | null;
  canManage: boolean;
  dueOnDelivery: number;
  onChanged: () => void;
}) {
  const summary = useSWR(canManage ? "steadfast-summary" : null, steadfastSummary, {
    revalidateOnFocus: false,
  });
  const onSteadfast = isSteadfast(shipment);
  const tracking = useSWR(
    canManage && onSteadfast && summary.data?.connected ? ["steadfast-track", orderId] : null,
    () => trackSteadfast(orderId),
    {
      refreshInterval: 60_000,
      revalidateOnFocus: true,
      onSuccess: (live) => {
        if (live.shipment && live.shipment.version !== shipment?.version) onChanged();
      },
    },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!canManage || summary.isLoading) return null;
  if (!summary.data?.connected) {
    return (
      <p className="mb-4 rounded-xl border border-dashed border-line p-3 text-sm text-muted">
        <Truck className="mr-1.5 inline h-4 w-4" />
        Steadfast isn&apos;t connected yet, so enter the courier and tracking code below by hand.
      </p>
    );
  }

  if (onSteadfast && shipment) {
    const live = tracking.data;
    return (
      <div className="mb-4 rounded-xl border border-line bg-surface-2 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Steadfast · live</p>
            <p className="mt-1 flex items-center gap-2 text-base font-semibold">
              <span className={`h-2.5 w-2.5 rounded-full ${tracking.isValidating ? "animate-pulse bg-accent" : "bg-success"}`} />
              {live?.label ?? (tracking.error ? "Couldn't reach Steadfast" : "Checking…")}
            </p>
            <p className="mt-1 text-sm text-muted">
              Tracking <span className="font-mono text-fg">{shipment.tracking_number}</span>
              {live?.checked_at &&
                " · checked " +
                  new Date(live.checked_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className={secondaryClass}
              onClick={() => void tracking.mutate()}
              disabled={tracking.isValidating}
              aria-label="Refresh tracking"
            >
              <RefreshCw className={`h-4 w-4 ${tracking.isValidating ? "animate-spin" : ""}`} />
            </button>
            {shipment.tracking_url && (
              <a href={shipment.tracking_url} target="_blank" rel="noreferrer" className={secondaryClass}>
                Track <ExternalLink className="ml-1 inline h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
        <ErrorMessage message={(tracking.error as Error)?.message ?? ""} />
      </div>
    );
  }

  const canBook = orderStatus === "confirmed" && (!shipment || shipment.status === "preparing");
  if (!canBook) return null;
  return (
    <div className="mb-4 rounded-xl border border-line bg-surface-2 p-4">
      <p className="text-sm">
        Book this parcel with <strong>Steadfast</strong>. The rider collects{" "}
        <strong>{formatPrice(dueOnDelivery)}</strong>.
      </p>
      <ErrorMessage message={error} />
      <button
        type="button"
        className={buttonClass + " mt-3"}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await bookSteadfast(orderId);
            onChanged();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <PackageCheck className="mr-1.5 inline h-4 w-4" />
        {busy ? "Booking…" : "Send to Steadfast"}
      </button>
    </div>
  );
}
