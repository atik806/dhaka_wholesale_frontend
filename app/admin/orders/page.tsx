"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fetchOrders, deleteOrder } from "@/src/lib/admin-api";
import { DataTable, RowButton, type Column } from "@/src/components/admin/DataTable";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { buttonClasses } from "@/src/components/ui/Button";
import { formatPrice } from "@/src/lib/utils";
import { Archive, Plus } from "lucide-react";
import useSWR from "swr";
import { useAdminAccess } from "@/src/components/admin/operations/AccessContext";
import { can } from "@/src/lib/operations-api";
import { PageTitle, Segmented, dateTime } from "@/src/components/admin/operations/shared";
import { useToast } from "@/src/providers/ToastProvider";
import type { Order } from "@/src/lib/admin-api";

const statusFilters = [
  "All",
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function OrdersPage() {
  const router = useRouter();
  const { permissions } = useAdminAccess();
  const [page, setPage] = useState(1);
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const {
    data: result,
    error,
    isLoading: loading,
    mutate,
  } = useSWR(
    ["admin-orders", page, statusFilter, search],
    () =>
      fetchOrders({
        page,
        limit: 25,
        status: statusFilter === "All" ? undefined : statusFilter.toLowerCase(),
        search,
      }),
    { refreshInterval: 30000 },
  );
  const filtered = result?.orders ?? [];

  const handleDelete = useCallback(
    async (orderId: string) => {
      const ok = await confirm(
        "Archive this order?",
        "A pending order is cancelled and its stock goes back on the shelf. The history stays.",
        { confirmLabel: "Archive", danger: true },
      );
      if (!ok) return;
      try {
        await deleteOrder(orderId);
        addToast("Order archived", "success");
        await mutate();
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : "Failed to archive order",
          "error",
        );
      }
    },
    [confirm, addToast, mutate],
  );

  const total = (order: Order) => <span className="tabular text-[15px] font-bold text-price">{formatPrice(order.total)}</span>;
  const archive = (order: Order) =>
    can(permissions, "*") && (
      <RowButton danger aria-label={`Archive order ${order.id.slice(0, 8)}`} onClick={() => void handleDelete(order.id)}>
        <Archive className="h-4 w-4" />
      </RowButton>
    );

  const columns: Column<Order>[] = [
    {
      key: "customer",
      label: "Customer",
      render: (order) => (
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-fg">{customerName(order)}</p>
          <p className="tabular mt-0.5 text-[13px] text-muted">{order.shipping_address?.phone || order.profiles?.email || ""}</p>
        </div>
      ),
    },
    { key: "id", label: "Order", render: (order) => <span className="font-mono text-[13px] text-muted">#{order.id.slice(0, 8)}</span> },
    { key: "created_at", label: "Placed", render: (order) => <span className="tabular whitespace-nowrap text-muted">{dateTime(order.created_at)}</span> },
    { key: "status", label: "Status", render: (order) => <StatusBadge status={order.status} /> },
    { key: "payment_status", label: "Payment", render: (order) => <StatusBadge status={order.payment_status} label={order.payment_status === "pending" ? "Not paid" : undefined} /> },
    { key: "total", label: "Total", end: true, render: total },
    { key: "actions", label: "", end: true, render: archive },
  ];

  return (
    <div>
      {dialog}
      <PageTitle title="Orders" description="Every order from the shop, newest first.">
        <Link href="/admin/receipt" className={buttonClasses({ variant: "outline" })}><Plus className="h-4 w-4" />Phone or Facebook order</Link>
      </PageTitle>

      <Segmented
        label="Order status"
        options={statusFilters.map((s) => ({ value: s, label: s }))}
        value={statusFilter}
        onChange={(s) => {
          setStatusFilter(s);
          setPage(1);
        }}
        className="mb-4 w-fit"
      />

      <DataTable<Order>
        columns={columns}
        data={filtered}
        keyExtractor={(o) => o.id}
        onRowClick={(order) => router.push(`/admin/orders/${order.id}`)}
        searchable
        searchValue={search}
        searchPlaceholder="Search orders"
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        pagination={{
          page,
          totalPages: result?.meta.totalPages ?? 0,
          onPageChange: setPage,
        }}
        loading={loading}
        error={(error as Error)?.message}
        onRetry={() => mutate()}
        drawing="bag"
        emptyTitle={statusFilter === "All" ? "No orders yet" : `No ${statusFilter.toLowerCase()} orders`}
        emptyText="Orders appear here the moment they are placed."
        mobileCard={(order) => (
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold text-fg">{customerName(order)}</p>
              <p className="tabular mt-0.5 text-[13px] text-muted">{dateTime(order.created_at)}, <span className="font-mono">#{order.id.slice(0, 8)}</span></p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <StatusBadge status={order.status} />
                {order.payment_status === "paid" && <StatusBadge status="paid" />}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end justify-between gap-2 self-stretch">{total(order)}{archive(order)}</div>
          </div>
        )}
      />
    </div>
  );
}

function customerName(order: Order): string {
  const address = order.shipping_address;
  return [address?.firstName, address?.lastName].filter(Boolean).join(" ") || order.profiles?.name || "No name";
}
