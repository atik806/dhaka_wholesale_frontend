"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Loader2 } from "lucide-react";
import useSWR from "swr";
import {
  opsGet,
  opsSave,
  reportCsv,
  type SalesReport,
} from "@/src/lib/operations-api";
import { RevenueChart } from "@/src/components/admin/RevenueChart";
import { Stats } from "@/src/components/admin/StatsCard";
import { buttonClasses } from "@/src/components/ui/Button";
import { cn, formatPrice } from "@/src/lib/utils";
import { useAdminAccess } from "./AccessContext";
import {
  Panel,
  PageTitle,
  Field,
  ErrorMessage,
  inputClass,
  buttonClass,
  LoadingRows,
  Nothing,
  Segmented,
} from "./shared";
type Options = {
  products: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  couriers: string[];
};
const today = () =>
  new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const daysAgo = (n: number) =>
  new Date(Date.now() + 6 * 3600000 - n * 86400000).toISOString().slice(0, 10);
const ranges = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "month", label: "This month" },
  { value: "last", label: "Last month" },
];
function rangeDates(range: string): [string, string] {
  if (range === "month") return [today().slice(0, 8) + "01", today()];
  if (range === "last") {
    const end = new Date(today().slice(0, 8) + "01T00:00:00Z");
    end.setUTCDate(0);
    const last = end.toISOString().slice(0, 10);
    return [last.slice(0, 8) + "01", last];
  }
  return [daysAgo(Number(range) - 1), today()];
}

/** Report lines in the order a shopkeeper reads them. */
const sections: { title: string; note?: string; keys: [string, string][] }[] = [
  {
    title: "Money",
    note: "Profit stays unknown until every item sold has a cost.",
    keys: [
      ["sales", "Sales"],
      ["discounts", "Discounts given"],
      ["refunds", "Refunds"],
      ["net_sales", "Sales after refunds"],
      ["known_cogs", "Cost of goods"],
      ["estimated_gross_profit", "Estimated profit"],
      ["shipping_revenue", "Delivery fees collected"],
      ["known_delivery_costs", "Paid to couriers"],
      ["estimated_contribution", "Left after delivery"],
      ["cash_collected", "Cash collected"],
      ["cash_refunded", "Cash refunded"],
      ["missing_cost_lines", "Items sold without a cost"],
      ["missing_delivery_costs", "Parcels without a cost"],
    ],
  },
  {
    title: "Orders",
    keys: [
      ["orders", "Placed"],
      ["delivered_orders", "Delivered"],
      ["cancelled_orders", "Cancelled"],
      ["cancel_rate", "Cancelled, share"],
      ["returned_orders", "Returned"],
      ["return_rate", "Returned, share"],
      ["failed_delivery_orders", "Failed deliveries"],
      ["delivery_failure_rate", "Failed deliveries, share"],
    ],
  },
];
const money = (value: number | null | undefined) =>
  value === null || value === undefined ? "Unknown" : formatPrice(value);
const format = (key: string, value: number | null) =>
  value === null ? "Unknown" : key.endsWith("_rate") ? value + "%" : /orders|missing/.test(key) ? String(value) : formatPrice(value);

export function ReportsPage() {
  const { permissions } = useAdminAccess();
  const [from, setFrom] = useState(() =>
      new Date(Date.now() + 6 * 3600000 - 29 * 86400000)
        .toISOString()
        .slice(0, 10),
    ),
    [to, setTo] = useState(today),
    [search, setSearch] = useState(""),
    [product, setProduct] = useState(""),
    [category, setCategory] = useState(""),
    [courier, setCourier] = useState(""),
    [report, setReport] = useState<SalesReport | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { data: options } = useSWR(["report-options", search], () =>
    opsGet<Options>("report-options", { search }),
  );
  const { data: settings, mutate: refreshSettings } = useSWR(
    permissions.includes("*") ? "operations-settings" : null,
    () =>
      opsGet<{ review_after_hours: number; return_window_days: number }>(
        "settings",
      ),
  );
  async function load(start = from, end = to) {
    setBusy(true);
    setError("");
    try {
      const result = await opsGet<SalesReport>("reports", {
        from: new Date(start + "T00:00:00+06:00").toISOString(),
        to: new Date(
          new Date(end + "T00:00:00+06:00").getTime() + 86400000,
        ).toISOString(),
        product_id: product,
        category_id: category,
        courier,
      });
      setReport(result.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  // The last 30 days are ready when the page opens.
  const opened = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (opened.current) return;
      opened.current = true;
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  });
  function pick(range: string) {
    const [start, end] = rangeDates(range);
    setFrom(start);
    setTo(end);
    void load(start, end);
  }
  const picked = ranges.find((r) => rangeDates(r.value).join() === [from, to].join())?.value ?? "";
  const summary = report?.summary ?? {};
  const bestSale = Math.max(1, ...(report?.products ?? []).map((p) => p.sales));
  function download() {
    if (!report) return;
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + reportCsv(report)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "sales-report-" +
      report.from.slice(0, 10) +
      "-" +
      report.to.slice(0, 10) +
      ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageTitle
        title="Business reports"
        description="Sales, refunds, costs and cash. All dates are Dhaka time."
      >
        {report && (
          <button type="button" className={buttonClasses({ variant: "outline" })} onClick={download}>
            <Download className="h-4 w-4" />
            <span>Download <span className="sr-only">this report as </span>CSV</span>
          </button>
        )}
      </PageTitle>
      <div className="space-y-6">
        <Panel>
          <Segmented label="Period" options={ranges} value={picked} onChange={pick} className="w-fit" />
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void load();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="From">
                <input
                  type="date"
                  className={inputClass}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  required
                />
              </Field>
              <Field label="Through">
                <input
                  type="date"
                  className={inputClass}
                  value={to}
                  min={from}
                  onChange={(e) => setTo(e.target.value)}
                  required
                />
              </Field>
              <Field label="Find product">
                <input
                  className={inputClass}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setProduct("");
                  }}
                  placeholder="Search product names"
                />
              </Field>
              <Field label="With product">
                <select
                  className={inputClass}
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                >
                  <option value="">All products</option>
                  {options?.data.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="With category">
                <select
                  className={inputClass}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All categories</option>
                  {options?.data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Courier">
                <select
                  className={inputClass}
                  value={courier}
                  onChange={(e) => setCourier(e.target.value)}
                >
                  <option value="">All couriers</option>
                  {options?.data.couriers.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button className={buttonClass} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {busy ? "Adding it up" : "Generate report"}
            </button>
          </form>
          <ErrorMessage message={error} />
        </Panel>
        {!report && busy && <LoadingRows rows={2} className="h-40" />}
        {report && (
          <div className={cn("space-y-6 transition-opacity duration-300", busy && "opacity-50")}>
            <Stats
              items={[
                { label: "Sales after refunds", value: money(summary.net_sales) },
                { label: "Estimated profit", value: money(summary.estimated_gross_profit) },
                { label: "Cash collected", value: money(summary.cash_collected) },
                { label: "Delivered orders", value: summary.delivered_orders ?? summary.orders ?? 0 },
              ]}
            />
            <Panel title="Delivered sales by order date">
              <RevenueChart
                data={(report.daily ?? []).map((d) => ({
                  date: d.report_date,
                  revenue: d.sales,
                  orders: d.orders,
                }))}
              />
            </Panel>
            <div className="grid items-start gap-6 xl:grid-cols-2">
              <Panel title="Best-selling products" description="Sales after discounts.">
                {report.products.length ? (
                  <ol className="space-y-4">
                    {report.products.map((p, i) => (
                      <li key={i}>
                        <div className="flex items-baseline justify-between gap-4 text-[15px]">
                          <span className="min-w-0 truncate font-semibold text-fg">{p.product_name}</span>
                          <span className="tabular shrink-0 font-bold text-price">{formatPrice(p.sales)}</span>
                        </div>
                        <span aria-hidden="true" className="my-1.5 block h-2">
                          <span className="grow-x block h-full rounded-r-[4px] bg-info" style={{ width: `${Math.max(1, (p.sales / bestSale) * 100)}%`, "--d": `${i * 60}ms` } as React.CSSProperties} />
                        </span>
                        <p className="tabular text-sm text-muted">{[`${p.units} units`, [p.size, p.color].filter(Boolean).join(" / "), p.sku_snapshot].filter(Boolean).join(", ")}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <Nothing title="No delivered sales" description="Nothing was delivered in this period." drawing="bag" />
                )}
              </Panel>
              <div className="space-y-6">
                {sections.map(({ title, note, keys }) => {
                  const lines = keys.filter(([key]) => key in summary);
                  return lines.length ? (
                    <Panel key={title} title={title} description={note}>
                      <dl className="space-y-2.5 text-[15px]">
                        {lines.map(([key, label]) => (
                          <div key={key} className="flex items-baseline justify-between gap-4">
                            <dt className="text-muted">{label}</dt>
                            <dd className="tabular font-semibold text-fg">{format(key, summary[key])}</dd>
                          </div>
                        ))}
                      </dl>
                    </Panel>
                  ) : null;
                })}
                <Panel title="Stock on the shelf">
                  <p className="tabular text-3xl font-bold tracking-tight text-fg">{formatPrice(report.stock_valuation.known_value)}</p>
                  {report.stock_valuation.missing_cost_items > 0 && (
                    <p className="text-sm text-muted">
                      {report.stock_valuation.missing_cost_items} items have no cost yet, so they are not counted.{" "}
                      <Link href="/admin/inventory" className="font-semibold text-link hover:underline">Add costs</Link>
                    </p>
                  )}
                </Panel>
              </div>
            </div>
            <p className="max-w-[75ch] text-sm text-muted">
              Sales count delivered orders placed in this period, minus refunds so far. Cash follows the day the money moved. Product and category filters include the whole matching order.
            </p>
          </div>
        )}
        {permissions.includes("*") && settings && (
          <Panel title="Rules" description="When an order counts as late, and how long customers can return things.">
            <form
              key={JSON.stringify(settings.data)}
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setError("");
                try {
                  await opsSave(
                    "settings",
                    {
                      review_after_hours: Number(f.get("review_after_hours")),
                      return_window_days: Number(f.get("return_window_days")),
                    },
                    "PATCH",
                  );
                  await refreshSettings();
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Mark review overdue after (hours)">
                  <input
                    name="review_after_hours"
                    type="number"
                    min="1"
                    max="720"
                    defaultValue={settings.data.review_after_hours}
                    className={inputClass}
                    required
                  />
                </Field>
                <Field label="Return window after delivery (days)">
                  <input
                    name="return_window_days"
                    type="number"
                    min="1"
                    max="365"
                    defaultValue={settings.data.return_window_days}
                    className={inputClass}
                    required
                  />
                </Field>
              </div>
              <button className={buttonClass}>Save rules</button>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}
