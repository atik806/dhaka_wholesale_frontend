"use client";

import { motion } from "framer-motion";
import { DELIVERY_CHARGES, DELIVERY_ZONE_LABELS, type DeliveryZone } from "@/src/lib/constants";
import { cn } from "@/src/lib/utils";

/** Inside or outside Dhaka: a two-way switch whose marker slides across. */
export function ZonePicker({ zone, onChange, id }: { zone: DeliveryZone; onChange: (zone: DeliveryZone) => void; id: string }) {
  return (
    <div role="group" aria-label="Delivery area" className="grid grid-cols-2 rounded-xl bg-surface-2 p-1">
      {(["inside_dhaka", "outside_dhaka"] as const).map((option) => {
        const selected = zone === option;
        return (
          <button key={option} type="button" onClick={() => onChange(option)} aria-pressed={selected} className="relative min-h-14 rounded-lg px-2 py-2 text-center">
            {selected && <motion.span layoutId={`zone-${id}`} aria-hidden="true" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-lg bg-surface shadow-[0_0_0_2px_var(--accent),0_4px_12px_hsl(var(--shadow-color)/0.12)]" />}
            <span className={cn("relative block text-sm font-semibold", selected ? "text-fg" : "text-muted")}>{DELIVERY_ZONE_LABELS[option]}</span>
            <span className="tabular relative block text-[13px] text-muted">৳{DELIVERY_CHARGES[option]}</span>
          </button>
        );
      })}
    </div>
  );
}
