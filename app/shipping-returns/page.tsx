import { Truck } from "lucide-react";
import { Reveal } from "@/src/components/motion/Reveal";
import { InfoRow, PageHeader } from "@/src/components/ui/PageHeader";
import { DELIVERY_TIMES } from "@/src/lib/constants";

const zones = [
  { zone: "Inside Dhaka", charge: "৳80", time: DELIVERY_TIMES.inside_dhaka, duration: "2.6s" },
  { zone: "Outside Dhaka", charge: "৳120", time: DELIVERY_TIMES.outside_dhaka, duration: "4.2s" },
];

const policies = [
  {
    title: "Shipping",
    content: [
      "Payment method: Cash on Delivery (COD) only — no cards, PayPal, bKash, or Nagad online yet.",
      "Orders are processed within 1–2 business days.",
      "We ship across Bangladesh (all districts).",
      "Track status anytime in My Account → Order History after you sign in.",
    ],
  },
  {
    title: "Returns and exchanges",
    content: [
      "We accept returns within 7 days of delivery for defective or incorrect items.",
      "Items should be unused and in original packaging when possible.",
      "To start a return, open My Account order history or contact support with your order number.",
      "Return shipping is free for defective items we shipped incorrectly.",
      "For COD orders, approved refunds or replacements are arranged after we verify the return (usually 3–5 business days).",
      "Delivery charges are non-refundable for non-defective returns.",
    ],
  },
  {
    title: "Damage and defects",
    content: [
      "If your item arrives damaged or defective, contact us within 48 hours.",
      "Include your order number and photos of the damage.",
      "We will provide a free replacement or a full refund of the item price (including shipping when the fault is ours).",
      "Bulk orders: defective units will be replaced at no extra cost.",
    ],
  },
  {
    title: "Processing times",
    content: [
      "Orders are processed on business days, excluding public holidays.",
      "Peak season may take a little longer — check My Account for the latest status.",
      "COD orders may be confirmed by phone before dispatch.",
    ],
  },
];

export default function ShippingReturnsPage() {
  return (
    <div className="bg-canvas pb-16">
      <PageHeader title="Shipping and returns" crumb="Shipping & Returns">We deliver to every district of Bangladesh. The charge depends only on where the parcel goes.</PageHeader>

      <section aria-label="Delivery rates" className="container grid gap-4 py-10 sm:gap-6 sm:py-14 md:grid-cols-2">
        {zones.map(({ zone, charge, time, duration }, i) => (
          <Reveal key={zone} variant="zoom" delay={i * 110}>
            <div className={`ticket px-10 py-8 sm:px-12 sm:py-10 ${i ? "bg-brand text-brand-fg" : "bg-accent text-accent-fg"}`}>
              <h2 className="font-sans text-lg font-semibold tracking-normal text-current">{zone}</h2>
              <p className="tabular mt-1 text-6xl font-bold leading-none sm:text-7xl">{charge}</p>
              {/* The farther zone's truck takes longer to cross. */}
              <div aria-hidden="true" className="relative my-6 h-7">
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[repeating-linear-gradient(90deg,currentColor_0_8px,transparent_8px_16px)] opacity-40" />
                <span className="road absolute bottom-0.5" style={{ animationDuration: duration }}><Truck className="h-6 w-6" strokeWidth={1.8} /></span>
              </div>
              <p className="text-lg font-semibold">Usually {time}</p>
            </div>
          </Reveal>
        ))}
      </section>

      <div className="container max-w-5xl">
        {policies.map(({ title, content }) => (
          <Reveal key={title}>
            <InfoRow title={title}>
              <ul className="list-disc space-y-2.5 pl-5 marker:text-accent">{content.map((line) => <li key={line}>{line}</li>)}</ul>
            </InfoRow>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
