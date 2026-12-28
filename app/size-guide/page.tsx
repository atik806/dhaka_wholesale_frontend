"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Reveal } from "@/src/components/motion/Reveal";
import { InfoRow, PageHeader } from "@/src/components/ui/PageHeader";
import { cn } from "@/src/lib/utils";

const sizeTables = [
  {
    category: "Clothing",
    headers: ["Size", "Chest", "Waist", "Hip"],
    rows: [
      ["XS", "31-33", "26-28", "33-35"],
      ["S", "34-36", "29-31", "36-38"],
      ["M", "37-39", "32-34", "39-41"],
      ["L", "40-42", "35-37", "42-44"],
      ["XL", "43-45", "38-40", "45-47"],
      ["XXL", "46-48", "41-43", "48-50"],
    ],
  },
  {
    category: "Shoes",
    headers: ["Size", "UK", "EU", "Foot Length"],
    rows: [
      ["US 6", "5.5", "39", "9.4\""],
      ["US 7", "6.5", "40", "9.8\""],
      ["US 8", "7.5", "41", "10.2\""],
      ["US 9", "8.5", "42", "10.6\""],
      ["US 10", "9.5", "43", "11\""],
      ["US 11", "10.5", "44", "11.4\""],
    ],
  },
  {
    category: "Accessories (One Size)",
    headers: ["Size", "Fit", "Adjustable"],
    rows: [
      ["Standard", "Fits most", "Yes"],
      ["Extended", "Larger fit", "Yes"],
    ],
  },
];

const measuringTips = [
  { term: "Chest", tip: "Measure around the fullest part of your chest, keeping the tape parallel to the floor." },
  { term: "Waist", tip: "Measure around your natural waistline, keeping the tape snug but not tight." },
  { term: "Hip", tip: "Measure around the fullest part of your hips, about 8 inches below your waist." },
  { term: "Inseam", tip: "Measure from the top of your inner thigh to the bottom of your ankle." },
];

export default function SizeGuidePage() {
  const [active, setActive] = useState(0);
  const table = sizeTables[active];

  return (
    <div className="bg-canvas pb-16">
      <PageHeader title="Size guide" crumb="Size Guide">All measurements are in inches unless noted.</PageHeader>

      <div className="container max-w-5xl pt-9">
        <div role="tablist" aria-label="Size charts" className="scrollbar-none mb-5 flex gap-2 overflow-x-auto">
          {sizeTables.map(({ category }, i) => (
            <button key={category} type="button" role="tab" id={`size-tab-${i}`} aria-selected={i === active} aria-controls="size-chart" onClick={() => setActive(i)} className={cn("relative h-11 shrink-0 rounded-full px-5 text-sm font-semibold", i === active ? "text-picked-fg" : "text-fg hover:bg-surface-2")}>
              {i === active && <motion.span layoutId="size-tab" aria-hidden="true" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-full bg-picked" />}
              <span className="relative">{category}</span>
            </button>
          ))}
        </div>
        <div key={active} id="size-chart" role="tabpanel" aria-labelledby={`size-tab-${active}`} tabIndex={0} className="overflow-x-auto rounded-2xl bg-surface shadow-[0_0_0_1px_var(--line)]">
          <table className="w-full border-collapse text-left text-base">
            <caption className="sr-only">{table.category} size chart</caption>
            <thead>
              <tr>{table.headers.map((header) => <th key={header} scope="col" className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-muted">{header}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={row[0]} className="enter border-t border-line transition-colors hover:bg-surface-2" style={{ "--d": `${i * 45}ms` } as React.CSSProperties}>
                  {row.map((value, k) => k === 0
                    ? <th key={k} scope="row" className="whitespace-nowrap px-5 py-4 font-bold text-fg">{value}</th>
                    : <td key={k} className="tabular whitespace-nowrap px-5 py-4 text-fg">{value}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mb-6 mt-14 text-3xl font-semibold text-fg">How to measure</h2>
        {measuringTips.map(({ term, tip }) => <Reveal key={term}><InfoRow title={term}>{tip}</InfoRow></Reveal>)}
      </div>
    </div>
  );
}
