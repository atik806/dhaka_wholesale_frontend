"use client";

import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import Link from "next/link";
import { ParcelRoute } from "@/src/components/checkout/ParcelRoute";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { buttonClasses } from "@/src/components/ui/Button";
import { DELIVERY_TIMES } from "@/src/lib/constants";
import { burstGlints } from "@/src/lib/motion";

interface OrderCompleteProps {
  orderId?: string;
  /** Guests have no account, so there is no order page to link to. */
  guest?: boolean;
}

const nextSteps = [
  { title: "We confirm by phone", description: "Our team will call you to confirm the order and the address." },
  { title: "Your parcel ships", description: `Delivery usually takes ${DELIVERY_TIMES.inside_dhaka} inside Dhaka and ${DELIVERY_TIMES.outside_dhaka} outside.` },
  { title: "You pay on delivery", description: "Check the parcel, then pay the delivery agent in cash." },
];

export function OrderComplete({ orderId, guest = false }: OrderCompleteProps) {
  const [copied, setCopied] = useState(false);
  const markRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // The button that got here sits at the bottom of a long page.
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
    const timers = [420, 760, 1150].map((delay, i) =>
      window.setTimeout(() => {
        const r = markRef.current?.getBoundingClientRect();
        if (r) burstGlints(r.left + r.width / 2, r.top + r.height / 2, { count: 10 + i * 3, spread: 80 + i * 45 });
      }, delay),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const copy = async () => {
    if (!orderId) return;
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* The number stays on screen to copy by hand. */
    }
  };
  const later = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

  return (
    <div className="min-h-screen bg-canvas">
      <section className="velvet text-brand-fg" style={{ "--light-x": "50%" } as React.CSSProperties}>
        <div className="container max-w-3xl py-12 text-center sm:py-16">
          <div ref={markRef} className="pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-fg">
            <span style={later(260)}><DrawnCheck className="h-10 w-10" /></span>
          </div>
          <h1 ref={headingRef} tabIndex={-1} className="enter mt-6 text-4xl font-semibold leading-tight text-brand-fg outline-none sm:text-5xl" style={later(160)}>
            Thank you — your order is placed
          </h1>
          <p className="enter mx-auto mt-3 max-w-[46ch] text-base leading-relaxed text-brand-fg/80" style={later(240)}>
            There is nothing to pay now. We will call you to confirm the delivery.
          </p>
          <div className="enter mx-auto mt-10 max-w-md" style={later(320)}>
            <ParcelRoute progress={1} driving label="Your order is being prepared" />
          </div>
          {orderId && (
            <div className="enter mx-auto mt-9 flex w-fit items-center gap-3 rounded-full border border-brand-fg/20 py-1.5 pl-5 pr-1.5" style={later(400)}>
              <span className="text-sm text-brand-fg/75">Order</span>
              <span className="font-mono text-lg font-semibold">#{orderId.slice(0, 8).toUpperCase()}</span>
              <button type="button" onClick={copy} aria-label="Copy order number" className="flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full bg-brand-fg/10 px-3 text-sm font-semibold transition-colors hover:bg-brand-fg/20">
                {copied ? <><DrawnCheck className="text-accent" />Copied</> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="container max-w-3xl py-10 sm:py-14">
        <h2 className="text-2xl font-semibold text-fg sm:text-3xl">What happens next</h2>
        <ol className="mt-6">
          {nextSteps.map(({ title, description }, i) => (
            <li key={title} className="enter relative flex gap-5 pb-8 last:pb-0" style={later(500 + i * 130)}>
              {i < nextSteps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[1.1875rem] top-10 w-0.5 bg-line-strong" />}
              <span aria-hidden="true" className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-base font-bold text-brand-fg">{i + 1}</span>
              <div className="pt-1.5">
                <p className="text-lg font-semibold leading-tight text-fg">{title}</p>
                <p className="mt-1 max-w-[52ch] text-[15px] leading-relaxed text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          {orderId && !guest && <Link href={`/account/orders/${orderId}`} className={buttonClasses({ size: "lg", className: "sheen" })}>See this order</Link>}
          <Link href="/shop" className={buttonClasses({ variant: orderId && !guest ? "outline" : "primary", size: "lg" })}>Keep shopping</Link>
        </div>
      </div>
    </div>
  );
}
