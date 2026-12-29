import { Ban, Check, Home, PackageCheck, Phone, Truck } from "lucide-react";
import { cn } from "@/src/lib/utils";

const STEPS = [
  { status: "pending", title: "Received", text: "We will call to confirm", staffText: "Call the customer", icon: Phone },
  { status: "confirmed", title: "Confirmed", text: "Being packed", staffText: "Pack it and book the courier", icon: PackageCheck },
  { status: "shipped", title: "On its way", text: "Handed to the courier", staffText: "The parcel left the shop", icon: Truck },
  { status: "delivered", title: "Delivered", text: "Thank you for your order", staffText: "Done", icon: Home },
];

const stepOf = (status: string) => Math.max(0, STEPS.findIndex((step) => step.status === status.toLowerCase()));

/** One-line status with a dot. */
export function OrderStatus({ status, className }: { status: string; className?: string }) {
  const name = (status || "pending").toLowerCase();
  const tone = name === "cancelled" ? "text-danger" : name === "delivered" ? "text-success" : "text-accent-text";
  return (
    <span className={cn("flex items-center gap-1.5 text-sm font-semibold", tone, className)}>
      <span aria-hidden="true" className={cn("h-2 w-2 rounded-full bg-current", ["pending", "confirmed", "shipped"].includes(name) && "animate-pulse")} />
      {name === "cancelled" ? "Cancelled" : STEPS[stepOf(name)].title}
    </span>
  );
}

/** The order's way from the call to the customer's door. `staff` says what to do next instead. */
export function OrderProgress({ status, staff = false }: { status: string; staff?: boolean }) {
  if (status.toLowerCase() === "cancelled") {
    return <p className="flex items-center gap-3 rounded-2xl bg-danger-soft p-5 text-base font-semibold text-danger"><Ban className="h-5 w-5 shrink-0" aria-hidden="true" />This order was cancelled.</p>;
  }
  const current = stepOf(status);
  return (
    <ol aria-label="Order progress" className="relative grid gap-6 sm:grid-cols-4 sm:gap-3">
      {STEPS.map(({ status: key, title, text, staffText, icon: Icon }, i) => {
        const reached = i <= current;
        return (
          <li key={key} aria-current={i === current ? "step" : undefined} className="relative flex items-start gap-4 sm:flex-col sm:items-center sm:gap-3 sm:text-center">
            {i > 0 && (
              <>
                {/* The connecting line: across on wide screens, down on phones. */}
                <span aria-hidden="true" className="absolute right-1/2 top-6 h-1 w-full -translate-y-1/2 bg-line-strong max-sm:hidden" />
                {reached && <span aria-hidden="true" className="grow-x absolute right-1/2 top-6 h-1 w-full -translate-y-1/2 bg-accent max-sm:hidden" style={{ "--d": `${200 + i * 260}ms` } as React.CSSProperties} />}
                <span aria-hidden="true" className={cn("absolute bottom-full left-6 h-6 w-1 -translate-x-1/2 sm:hidden", reached ? "bg-accent" : "bg-line-strong")} />
              </>
            )}
            <span className={cn("relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full", reached ? "pop bg-accent text-accent-fg" : "bg-surface-3 text-muted")} style={{ "--d": `${200 + i * 260}ms` } as React.CSSProperties}>
              {i < current ? <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
            </span>
            <span className={reached ? "" : "opacity-70"}>
              <span className="block text-base font-semibold text-fg">{title}</span>
              {i === current && <span className="block text-sm text-muted">{staff ? staffText : text}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
