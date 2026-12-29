"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { fetchDashboard, type DashboardStats } from "@/src/lib/admin-api";
import { Stats } from "@/src/components/admin/StatsCard";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { RevenueChart } from "@/src/components/admin/RevenueChart";
import { LoadingRows, Nothing, PageTitle, Panel, Row, Rows, Segmented, dateTime } from "@/src/components/admin/operations/shared";
import { CountUp } from "@/src/components/motion/RollingNumber";
import { Button } from "@/src/components/ui/Button";
import Image from "@/src/components/ui/Image";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { cn, formatPrice, safeImage } from "@/src/lib/utils";
import { useRealtimeInvalidate } from "@/src/hooks/useRealtimeInvalidate";

const dateRanges = [
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
  { label: "All time", value: "all" },
];

interface RecentOrder {
  id: string;
  status: string;
  total: number;
  created_at: string;
  profiles?: { name: string } | null;
}
interface LowStockProduct {
  id: string;
  name: string;
  stock: string;
  images: string[];
}

function buildRangeParams(range: string): { from?: string; to?: string } {
  const params: { from?: string; to?: string } = {};
  if (range !== "all") {
    const days = range === "7d" ? 7 : 30;
    const from = new Date();
    from.setDate(from.getDate() - days);
    params.from = from.toISOString();
  }
  return params;
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateRange, setDateRange] = useState("30d");

  const loadData = useCallback(async (range: string) => {
    try {
      const result = await fetchDashboard(buildRangeParams(range));
      setData(result);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const result = await fetchDashboard(buildRangeParams(dateRange));
        if (active) {
          setData(result);
          setError("");
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dateRange]);

  // All three reload the same dashboard, so only the first one polls;
  // otherwise every 30s tick fetched the whole dashboard three times.
  useRealtimeInvalidate({ table: "orders", onInvalidate: () => loadData(dateRange) });
  useRealtimeInvalidate({ table: "products", onInvalidate: () => loadData(dateRange), poll: false });
  useRealtimeInvalidate({ table: "contact_messages", onInvalidate: () => loadData(dateRange), poll: false });

  const stats = data?.stats;
  // The API always sends 30 days for the chart; the numbers above it follow the picked range.
  const days = data?.revenueData ?? [];
  const shownDays = dateRange === "7d" ? days.slice(-7) : days;
  const orders = (data?.recentOrders ?? []) as RecentOrder[];
  const lowStock = (data?.lowStockProducts ?? []) as LowStockProduct[];
  const rangeText = dateRange === "7d" ? "last 7 days" : dateRange === "30d" ? "last 30 days" : "all time";
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" }));

  return (
    <div>
      <PageTitle
        title={hour < 5 ? "Working late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}
        description={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Dhaka" })}
      />

      {error && !data ? (
        <Nothing title="The numbers could not be loaded" description={error}>
          <Button variant="outline" onClick={() => { setLoading(true); void loadData(dateRange); }}>Try again</Button>
        </Nothing>
      ) : (
        <div className="space-y-6">
          <Stats
            items={[
              { label: "Orders to review", value: stats?.pendingOrders ?? null, href: "/admin/order-review", tone: "waiting" },
              { label: "Unread messages", value: stats?.unreadMessages ?? null, href: "/admin/contact-messages", tone: "waiting" },
              { label: "New bug reports", value: stats?.pendingBugs ?? null, href: "/admin/bug-reports", tone: "waiting" },
            ]}
          />

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <Panel
              title="Paid sales"
              action={<Segmented label="Period" options={dateRanges} value={dateRange} onChange={(range) => { setLoading(true); setDateRange(range); }} />}
            >
              {loading && !data ? (
                <Skeleton className="h-80 rounded-xl" />
              ) : (
                <>
                  <div className={cn("transition-opacity duration-300", loading && "opacity-50")}>
                    <p className="text-4xl font-bold leading-tight tracking-tight text-fg sm:text-5xl"><CountUp value={formatPrice(stats?.totalRevenue ?? 0)} /></p>
                    <p className="mt-1 text-sm text-muted">Paid orders, {rangeText}. {dateRange === "all" && "The chart shows the last 30 days."}</p>
                  </div>
                  <RevenueChart data={shownDays} />
                </>
              )}
            </Panel>

            <Panel title="Running low" action={<PanelLink href="/admin/inventory">Inventory</PanelLink>}>
              {loading && !data ? <LoadingRows rows={3} /> : lowStock.length === 0 ? (
                <Nothing title="Everything is in stock" />
              ) : (
                <ul className="space-y-1">
                  {lowStock.map((product) => (
                    <li key={product.id} className="flex items-center gap-3.5 py-2">
                      <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-2"><Image src={safeImage(product.images)} alt="" fill sizes="48px" className="object-cover" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-medium leading-snug text-fg">{product.name}</span>
                        <StatusBadge status={product.stock} className="mt-1.5" />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <Panel title="Latest orders" action={<PanelLink href="/admin/orders">All orders</PanelLink>}>
            {loading && !data ? <LoadingRows /> : orders.length === 0 ? (
              <Nothing title="No orders yet" description="The first order will show up here." drawing="bag" />
            ) : (
              <Rows>
                {orders.map((order, i) => (
                  <Row key={order.id} index={i} className="group relative transition-colors duration-200 hover:bg-surface-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_8rem_7rem_6rem]">
                      <Link href={`/admin/orders/${order.id}`} className="truncate font-semibold text-fg after:absolute after:inset-0">{order.profiles?.name ?? `Order #${order.id.slice(0, 8)}`}</Link>
                      <span className="tabular text-right font-bold text-price sm:order-last">{formatPrice(order.total)}</span>
                      <span className="tabular text-sm text-muted">{dateTime(order.created_at)}</span>
                      <span className="flex max-sm:justify-end"><StatusBadge status={order.status} /></span>
                    </div>
                  </Row>
                ))}
              </Rows>
            )}
          </Panel>

          <Stats
            items={[
              { label: "Orders so far", value: stats?.totalOrders ?? null, href: "/admin/orders" },
              { label: "Products in the shop", value: stats?.totalProducts ?? null, href: "/admin/products" },
              { label: "Customer accounts", value: stats?.totalUsers ?? null, href: "/admin/users" },
            ]}
          />
        </div>
      )}
    </div>
  );
}

function PanelLink({ href, children }: { href: string; children: string }) {
  return <Link href={href} className="link-draw pb-0.5 text-sm font-semibold text-link">{children}</Link>;
}
