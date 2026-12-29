import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CountUp } from "@/src/components/motion/RollingNumber";
import { cn } from "@/src/lib/utils";

export interface Stat {
  label: string;
  value: string | number | null;
  /** Where the number leads. */
  href?: string;
  /** Colour for numbers that need somebody. */
  tone?: "waiting" | "bad";
}

/** Figures side by side in one panel, hairlines between them. */
export function Stats({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <dl className={cn("grid overflow-hidden rounded-2xl bg-line shadow-[0_0_0_1px_var(--line)] gap-px", items.length === 4 ? "grid-cols-2 xl:grid-cols-4" : "grid-cols-3", className)}>
      {items.map(({ label, value, href, tone }) => {
        const active = tone && Number(value) > 0;
        return (
          <div key={label} className={cn("group relative flex flex-col-reverse justify-end bg-surface px-3 py-3.5 sm:px-6 sm:py-5", href && "transition-colors duration-200 hover:bg-surface-2")}>
            <dt className="text-[13px] leading-snug text-muted sm:text-sm">
              {href ? <Link href={href} className="after:absolute after:inset-0">{label}</Link> : label}
              {href && <ArrowUpRight aria-hidden="true" className="absolute right-4 top-4 h-4 w-4 text-muted transition-transform duration-300 ease-soft group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg max-sm:hidden" />}
            </dt>
            <dd className={cn("text-2xl font-bold leading-tight tracking-tight sm:text-3xl", active ? (tone === "bad" ? "text-danger" : "text-accent-text") : "text-fg")}>
              {value === null ? <span aria-label="Loading">–</span> : <CountUp value={typeof value === "number" ? value.toLocaleString("en-US") : value} />}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
