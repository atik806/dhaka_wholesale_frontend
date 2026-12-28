"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { formatPrice } from "@/src/lib/utils";
import { prefersReducedMotion } from "@/src/lib/motion";

interface Day {
  date: string;
  revenue: number;
  orders: number;
}

const dayLabel = (date: string) => new Date(date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function DayTip({ active, payload }: { active?: boolean; payload?: readonly { payload?: Day }[] }) {
  const day = active ? payload?.[0]?.payload : undefined;
  if (!day) return null;
  return (
    <div className="rounded-xl bg-brand-deep px-4 py-3 text-brand-fg shadow-lg">
      <p className="text-xs text-brand-fg/75">{dayLabel(day.date)}</p>
      <p className="tabular text-lg font-bold leading-snug">{formatPrice(day.revenue)}</p>
      <p className="tabular text-xs text-brand-fg/75">{day.orders} {day.orders === 1 ? "order" : "orders"}</p>
    </div>
  );
}

export function RevenueChart({ data }: { data: Day[] }) {
  if (!data.length) return <p className="flex h-56 items-center justify-center text-sm text-muted">No sales to draw yet</p>;
  return (
    <figure className="m-0">
      <div className="h-[220px] sm:h-[280px]" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--info)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--info)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="date" tickFormatter={dayLabel} tick={{ fontSize: 12, fill: "var(--fg-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={36} tickMargin={8} />
            <YAxis tick={{ fontSize: 12, fill: "var(--fg-muted)" }} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${Number((v / 1000).toFixed(1))}k` : String(v))} width={40} />
            <Tooltip content={DayTip} cursor={{ stroke: "var(--line-strong)", strokeWidth: 1 }} isAnimationActive={false} />
            <Area type="monotone" dataKey="revenue" stroke="var(--info)" strokeWidth={2} strokeLinecap="round" fill="url(#revenueGrad)" activeDot={{ r: 5, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={!prefersReducedMotion()} animationDuration={1100} animationEasing="ease-out" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {/* The same numbers for screen readers. */}
      <table className="sr-only">
        <caption>Paid sales by day</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Sales</th><th scope="col">Orders</th></tr></thead>
        <tbody>{data.map((day) => <tr key={day.date}><th scope="row">{dayLabel(day.date)}</th><td>{formatPrice(day.revenue)}</td><td>{day.orders}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
