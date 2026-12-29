import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { DELIVERY_ZONE_LABELS, type DeliveryZone } from "@/src/lib/constants";
import type { CheckoutQuote } from "@/src/lib/auth-api";
import { formatPrice } from "@/src/lib/utils";

function Row({ label, value, saving = false }: { label: React.ReactNode; value: string; saving?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${saving ? "text-success" : ""}`}>
      <dt className={saving ? "font-medium" : "text-muted"}>{label}</dt>
      <dd className={`shrink-0 font-semibold ${saving ? "" : "text-fg"}`}><RollingNumber value={value} /></dd>
    </div>
  );
}

/** Price breakdown for a quote, shared by the cart and checkout. */
export function OrderTotals({ quote, zone, totalLabel = "Total" }: { quote: CheckoutQuote; zone: DeliveryZone; totalLabel?: string }) {
  return (
    <dl className="space-y-2.5 text-[15px]">
      <Row label="Subtotal" value={formatPrice(quote.original_subtotal)} />
      {quote.combo_discount > 0 && <Row saving label="Combo savings" value={`−${formatPrice(quote.combo_discount)}`} />}
      {quote.applied_combos.map((combo) => <div key={combo.id} className="text-[13px] text-muted">{combo.title} × {combo.quantity}</div>)}
      {quote.coupon_discount > 0 && <Row saving label={`Coupon ${quote.coupon_code}`} value={`−${formatPrice(quote.coupon_discount)}`} />}
      <Row label={`Delivery, ${DELIVERY_ZONE_LABELS[zone].toLowerCase().replace("dhaka", "Dhaka")}`} value={formatPrice(quote.shipping_cost)} />
      {quote.tax > 0 && <Row label="Tax" value={formatPrice(quote.tax)} />}
      <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3.5">
        <dt className="text-base font-bold text-fg">{totalLabel}</dt>
        <dd className="shrink-0 text-[1.7rem] font-bold leading-none text-price"><RollingNumber value={formatPrice(quote.total)} /></dd>
      </div>
    </dl>
  );
}
