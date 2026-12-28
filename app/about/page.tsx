"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { buttonClasses } from "@/src/components/ui/Button";
import { Drawing } from "@/src/components/ui/Drawing";
import { InfoRow } from "@/src/components/ui/PageHeader";
import { SITE_MOTTO } from "@/src/lib/constants";

const values = [
  { title: "Curated with care", description: "Every product in our collection is handpicked. No filler, no junk — just stuff we'd actually want to buy ourselves." },
  { title: "Fast, reliable shipping", description: "We ship across Bangladesh quickly and carefully. Your order won't get lost in the void." },
  { title: "Quality guaranteed", description: "Not happy? We'll make it right. No drama, no 47-step return forms. Just send it back." },
  { title: "Fair prices", description: "We believe good products shouldn't cost a fortune. Great products at fair prices." },
  { title: "Built for real people", description: "We're not a faceless corporation. We're two friends who got tired of overpriced everything." },
];

const founders = [
  { name: "The Idea Guy", role: "Co-founder and chief tea drinker", bio: "Had the brilliant idea of starting a business while on his third cup of chai. Still not sure if it was the tea or the genius talking." },
  { name: "The One Who Said Yes", role: "Co-founder and head of everything else", bio: "Said “why not?” over a plate of biscuits and hasn't escaped since. Handles operations, logistics, and keeping the other founder grounded." },
];

export default function AboutPage() {
  return (
    <div className="bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "About" }]} />
        <section className="velvet relative overflow-hidden rounded-3xl text-brand-fg" style={{ "--light-x": "78%" } as React.CSSProperties}>
          <div className="grid items-center gap-4 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h1 className="max-w-[15ch] text-4xl font-semibold leading-[1.06] text-brand-fg sm:text-6xl"><Words now>Two friends, a lot of tea</Words></h1>
              <p className="enter mt-5 max-w-[46ch] text-lg leading-relaxed text-brand-fg/80" style={{ "--d": "240ms" } as React.CSSProperties}>
                And one questionable business decision that somehow worked out.
              </p>
            </div>
            {/* The drawing takes its lines from the text colour, so lift them on navy. */}
            <Drawing name="tea" className="mx-auto h-48 w-64 [--fg:var(--brand-fg)] sm:h-60 sm:w-80" />
          </div>
        </section>
      </div>

      <section className="container max-w-4xl py-12 sm:py-20">
        <Reveal><p className="text-xl leading-relaxed text-fg sm:text-2xl sm:leading-relaxed">
          It all started on a random afternoon at a tea stall. Two friends were sitting there, sipping chai, eating biscuits, and doing what every Bangladeshi does in their free time — complaining about how expensive everything has gotten online.
        </p></Reveal>
        <div className="my-12 space-y-7 sm:my-16">
          <Reveal variant="left"><blockquote className="max-w-[24ch] font-serif text-3xl font-semibold leading-snug text-fg sm:text-4xl">&ldquo;Bro, this thing costs like ৳500 online but you can get it for ৳200 wholesale.&rdquo;</blockquote></Reveal>
          <Reveal variant="right" delay={120}><blockquote className="ml-auto max-w-[20ch] text-right font-serif text-3xl font-semibold leading-snug text-accent-text sm:text-4xl">&ldquo;What if we just… sold it ourselves?&rdquo;</blockquote></Reveal>
          <Reveal delay={200}><p className="text-center text-base text-muted">A long pause. Another sip of tea. A biscuit crumb fell on the table.</p></Reveal>
          <Reveal variant="left" delay={260}><blockquote className="font-serif text-3xl font-semibold leading-snug text-fg sm:text-4xl">&ldquo;Yeah, let&apos;s do it.&rdquo;</blockquote></Reveal>
        </div>
        <Reveal><p className="text-lg leading-relaxed text-muted">
          And just like that — with zero business plan, zero funding, and one very strong cup of tea — Dhaka Wholesale was born. We started from our rooms, source products we actually believe in, and now we&apos;re here. Still drinking tea. Still figuring things out. But now we&apos;re doing it with a website and everything.
        </p></Reveal>
        <Reveal><p className="mt-5 text-lg leading-relaxed text-muted">The tea stall still doesn&apos;t know they inspired a business.</p></Reveal>
      </section>

      <section className="container max-w-5xl pb-6">
        <Reveal variant="words"><h2 className="mb-8 text-3xl font-semibold text-fg sm:text-5xl"><Words>What we stand by</Words></h2></Reveal>
        {values.map(({ title, description }) => <Reveal key={title}><InfoRow title={title}>{description}</InfoRow></Reveal>)}
      </section>

      <section className="container max-w-5xl py-14 sm:py-20">
        <Reveal variant="words"><h2 className="mb-9 text-3xl font-semibold text-fg sm:text-5xl"><Words>The founders</Words></h2></Reveal>
        <div className="grid gap-10 sm:grid-cols-2 sm:gap-14">
          {founders.map(({ name, role, bio }, i) => (
            <Reveal key={name} delay={i * 110}>
              <h3 className="text-2xl font-semibold text-fg">{name}</h3>
              <p className="mt-1 text-[15px] font-medium text-accent-text">{role}</p>
              <p className="mt-3 text-base leading-relaxed text-muted">{bio}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-surface-2 py-14 text-center sm:py-20">
        <Reveal className="container">
          <p lang="bn" className="font-serif text-3xl font-semibold leading-relaxed text-fg sm:text-5xl sm:leading-relaxed">{SITE_MOTTO}</p>
          <p className="mt-2 text-base text-muted">Honesty is the capital of a business.</p>
          <Link href="/shop" className={buttonClasses({ size: "lg", className: "sheen group mt-7" })}>
            See what we picked
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </section>
    </div>
  );
}
