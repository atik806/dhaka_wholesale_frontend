import { Banknote } from "lucide-react";

export function PaymentForm() {
  return (
    <div className="flex items-start gap-4 rounded-xl bg-accent-soft p-4">
      <Banknote className="mt-0.5 h-7 w-7 shrink-0 text-accent-text" strokeWidth={1.75} aria-hidden="true" />
      <div>
        <p className="text-base font-semibold text-fg">Cash on delivery</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">Open the parcel, check it, then pay the delivery agent. No advance and no card.</p>
      </div>
    </div>
  );
}
