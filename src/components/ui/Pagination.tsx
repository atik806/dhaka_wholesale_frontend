"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/src/lib/utils";

/** Compact page list: 1 … n-1 n n+1 … last */
function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, current]);
  if (current - 1 > 1) pages.add(current - 1);
  if (current + 1 < total) pages.add(current + 1);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

const cell = "flex h-10 min-w-10 items-center max-[374px]:min-w-8 sm:h-11 sm:min-w-11 justify-center rounded-full text-sm font-semibold transition duration-200 disabled:opacity-35";

export function Pagination({ page, totalPages, onChange, className }: { page: number; totalPages: number; onChange: (page: number) => void; className?: string }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cn("mt-10 flex flex-wrap items-center justify-center gap-0.5 sm:gap-1", className)}>
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page" className={cn(cell, "text-fg enabled:hover:bg-surface-3")}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      {pageWindow(page, totalPages).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">…</span>
        ) : (
          <button key={p} type="button" onClick={() => onChange(p)} aria-label={`Page ${p}`} aria-current={page === p ? "page" : undefined} className={cn(cell, "tabular relative", page === p ? "text-picked-fg" : "text-fg hover:bg-surface-3")}>
            {page === p && <motion.span layoutId="page-dot" aria-hidden="true" transition={{ type: "spring", stiffness: 460, damping: 36 }} className="absolute inset-0 rounded-full bg-picked" />}
            <span className="relative">{p}</span>
          </button>
        ),
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Next page" className={cn(cell, "text-fg enabled:hover:bg-surface-3")}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </nav>
  );
}
