"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { buttonClasses } from "@/src/components/ui/Button";
import { Drawing } from "@/src/components/ui/Drawing";
import { InfoRow } from "@/src/components/ui/PageHeader";
import { DELIVERY_TIMES, SITE_MOTTO } from "@/src/lib/constants";

const values = [
  { title: "Wholesale prices", description: "Our everyday prices are wholesale prices, so good accessories stay affordable." },
  { title: "Carefully selected", description: "We choose every product ourselves and list only what we would buy." },
  { title: "Nationwide delivery", description: `We deliver to all 64 districts of Bangladesh, usually within ${DELIVERY_TIMES.inside_dhaka} inside Dhaka and ${DELIVERY_TIMES.outside_dhaka} outside.` },
  { title: "Pay on delivery", description: "Check your parcel when it arrives, then pay in cash. No advance payment is needed." },
  { title: "Fair returns", description: "If an item arrives damaged or is not what you ordered, we replace it or refund you." },
];

export default function AboutPage() {
  return (
    <div className="bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "About" }]} />
        <section className="velvet relative overflow-hidden rounded-3xl text-brand-fg" style={{ "--light-x": "78%" } as React.CSSProperties}>
          <div className="grid items-center gap-4 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h1 className="max-w-[15ch] text-4xl font-semibold leading-[1.06] text-brand-fg sm:text-6xl"><Words now>Two friends, one simple idea</Words></h1>
              <p className="enter mt-5 max-w-[46ch] text-lg leading-relaxed text-brand-fg/80" style={{ "--d": "240ms" } as React.CSSProperties}>
                Sell quality accessories online at the price they cost in the wholesale market.
              </p>
            </div>
            {/* The drawing takes its lines from the text colour, so lift them on navy. */}
            <Drawing name="tea" className="mx-auto h-48 w-64 [--fg:var(--brand-fg)] sm:h-60 sm:w-80" />
          </div>
        </section>
      </div>

      <section className="container max-w-4xl py-12 sm:py-20">
        <Reveal><p className="text-xl leading-relaxed text-fg sm:text-2xl sm:leading-relaxed">
          Dhaka Wholesale began with a conversation over tea. Two friends had noticed that the same product could cost far more online than in the wholesale market.
        </p></Reveal>
        <div className="my-12 space-y-7 sm:my-16">
          <Reveal variant="left"><blockquote className="max-w-[24ch] font-serif text-3xl font-semibold leading-snug text-fg sm:text-4xl">&ldquo;This costs ৳500 online, and ৳200 wholesale.&rdquo;</blockquote></Reveal>
          <Reveal variant="right" delay={120}><blockquote className="ml-auto max-w-[20ch] text-right font-serif text-3xl font-semibold leading-snug text-accent-text sm:text-4xl">&ldquo;What if we sold it ourselves?&rdquo;</blockquote></Reveal>
        </div>
        <Reveal><p className="text-lg leading-relaxed text-muted">
          That question became this shop. We started small, working from our own rooms, and we still choose the products ourselves. Today we deliver across Bangladesh, and every order is paid for in cash after it arrives.
        </p></Reveal>
      </section>

      <section className="container max-w-5xl pb-14 sm:pb-20">
        <Reveal variant="words"><h2 className="mb-8 text-3xl font-semibold text-fg sm:text-5xl"><Words>What you can expect</Words></h2></Reveal>
        {values.map(({ title, description }) => <Reveal key={title}><InfoRow title={title}>{description}</InfoRow></Reveal>)}
      </section>

      <section className="bg-surface-2 py-14 text-center sm:py-20">
        <Reveal className="container">
          <p lang="bn" className="font-serif text-3xl font-semibold leading-relaxed text-fg sm:text-5xl sm:leading-relaxed">{SITE_MOTTO}</p>
          <p className="mt-2 text-base text-muted">Honesty is the capital of a business.</p>
          <Link href="/shop" className={buttonClasses({ size: "lg", className: "sheen group mt-7" })}>
            Shop all products
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
