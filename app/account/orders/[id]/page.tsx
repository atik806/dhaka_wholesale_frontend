"use client";

import { CustomerOrderOperations } from "@/src/components/account/CustomerOrderOperations";
import { useEffect, useState, useCallback } from "react";
import Image from "@/src/components/ui/Image";
import { useParams, useRouter } from "next/navigation";
import { OrderProgress } from "@/src/components/account/OrderProgress";
import { AskOnWhatsApp } from "@/src/components/layout/ChatButtons";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Modal } from "@/src/components/ui/Modal";
import { useAuthStore, useAuthHydrated } from "@/src/store/useAuthStore";
import {
  fetchUserOrder,
  cancelUserOrder,
  type UserOrder,
} from "@/src/lib/auth-api";
import { cn, formatPrice, formatDate, safeImage } from "@/src/lib/utils";
import { orderDiscountLines } from "@/src/lib/order-pricing";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Button } from "@/src/components/ui/Button";
import { Skeleton } from "@/src/components/ui/Skeleton";

export default function CustomerOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const user = useAuthStore((s) => s.user);
  const [order, setOrder] = useState<UserOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [confirming, setConfirming] = useState(false);

  // Reset view state whenever the target order or session changes (runs
  // during render, per React's "adjusting state when props change" pattern).
  const loadKey = `${hydrated ? (user?.id ?? "") : ""}:${id ?? ""}`;
  const [prevLoadKey, setPrevLoadKey] = useState(loadKey);
  if (prevLoadKey !== loadKey) {
    setPrevLoadKey(loadKey);
    setOrder(null);
    setError("");
    setLoading(true);
  }

  useEffect(() => {
    if (hydrated && !user) {
      router.replace(`/login?redirect=/account/orders/${id}`);
    }
  }, [hydrated, user, router, id]);

  useEffect(() => {
    if (!hydrated || !user || !id) return;
    let active = true;
    fetchUserOrder(id)
      .then((data) => {
        if (active) {
          setOrder(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load order");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [hydrated, user, id]);

  const handleCancel = useCallback(async () => {
    if (!order || order.status !== "pending") return;
    setCancelling(true);
    setCancelError("");
    try {
      await cancelUserOrder(order.id);
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Failed to cancel order");
    }
    // Reload either way: the cancel response has no items, and a conflict
    // means the order moved on (e.g. it was confirmed) since this page loaded.
    try {
      setOrder(await fetchUserOrder(order.id));
    } catch {
      // keep the current view; the error above already explains the outcome
    } finally {
      setCancelling(false);
      setConfirming(false);
    }
  }, [order]);

  const address = order?.shipping_address;
  const panel = "rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-7";
  const row = (label: string, amount: number) => (
    <div key={label} className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cn("tabular shrink-0 font-semibold", amount < 0 ? "text-success" : "text-fg")}>{amount < 0 ? `−${formatPrice(-amount)}` : formatPrice(amount)}</dd>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container max-w-5xl py-5 pb-14 sm:py-8">
        <Breadcrumbs items={[{ label: "Account", href: "/account" }, { label: order ? `#${order.id.slice(0, 8).toUpperCase()}` : "Order" }]} />

        {!hydrated || !user || loading ? (
          <div className="space-y-6" aria-label="Loading your order">
            <Skeleton className="h-11 w-72" />
            <Skeleton className="h-40 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        ) : error ? (
          <EmptyState page title="This order could not be loaded" description={error} actionLabel="Back to your account" actionHref="/account" />
        ) : order ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl font-semibold leading-tight text-fg sm:text-5xl">Order <span className="font-mono text-[0.8em] tracking-normal">#{order.id.slice(0, 8).toUpperCase()}</span></h1>
                <p className="tabular mt-1.5 text-[15px] text-muted">Placed {formatDate(order.created_at)}</p>
              </div>
              {order.status === "pending" && <Button variant="outline" className="text-danger!" onClick={() => { setCancelError(""); setConfirming(true); }}>Cancel this order</Button>}
            </div>

            {cancelError && <p role="alert" className="enter rounded-xl bg-danger-soft px-4 py-3 text-[15px] font-medium text-danger">{cancelError}</p>}

            <section aria-label="Order progress" className={panel}><OrderProgress status={order.status} /></section>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <section aria-label="Items" className={panel}>
                <h2 className="mb-2 text-xl font-semibold text-fg">What you ordered</h2>
                <ul className="divide-y divide-line">
                  {(order.order_items || []).map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-4">
                      <span className="relative h-24 w-[4.8rem] shrink-0 overflow-hidden rounded-xl bg-surface-2">
                        <Image src={safeImage(item.product_image ? [item.product_image] : [])} alt="" fill className="object-cover" sizes="77px" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-base font-medium leading-snug text-fg">{item.product_name}</span>
                        <span className="tabular mt-0.5 block text-sm text-muted">{[item.selected_size, item.selected_color, `${item.quantity} × ${formatPrice(item.price)}`].filter(Boolean).join(", ")}</span>
                      </span>
                      <span className="tabular shrink-0 text-base font-bold text-price">{formatPrice(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="space-y-2.5 border-t border-line pt-5 text-[15px]">
                  {orderDiscountLines(order).map((line) => row(line.label, line.amount))}
                  {row("Subtotal", order.subtotal)}
                  {row("Delivery", order.shipping_cost)}
                  {order.tax > 0 && row("Tax", order.tax)}
                  <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3.5">
                    <dt className="text-base font-bold text-fg">Total</dt>
                    <dd className="tabular text-2xl font-bold text-price">{formatPrice(order.total)}</dd>
                  </div>
                </dl>
              </section>

              <div className="space-y-6">
                <section className={panel}>
                  <h2 className="mb-2 text-xl font-semibold text-fg">Going to</h2>
                  {address ? (
                    <div className="break-words text-[15px] leading-relaxed text-muted">
                      <p className="font-semibold text-fg">{[address.firstName, address.lastName].filter(Boolean).join(" ")}</p>
                      <p>{address.address}</p>
                      <p>{[address.city, address.zipCode].filter(Boolean).join(", ")}</p>
                      {address.phone && <p className="tabular">{address.phone}</p>}
                      {address.email && <p className="break-all">{address.email}</p>}
                    </div>
                  ) : <p className="text-[15px] text-muted">No address was saved with this order.</p>}
                  {address?.order_note && <p className="mt-4 whitespace-pre-line break-words border-t border-line pt-4 text-[15px] text-fg"><span className="block text-sm font-semibold text-muted">Your message</span>{address.order_note}</p>}
                </section>
                <section className={panel}>
                  <h2 className="mb-1 text-xl font-semibold text-fg">Payment</h2>
                  <p className="text-[15px] text-muted">{order.payment_method === "cod" || !order.payment_method ? "Cash on delivery" : order.payment_method.replace(/_/g, " ")}{order.payment_status && `, ${order.payment_status}`}</p>
                </section>
                <AskOnWhatsApp about={`Hello, I have a question about my order #${order.id.slice(0, 8).toUpperCase()}`}>Ask about this order</AskOnWhatsApp>
              </div>
            </div>

            <CustomerOrderOperations order={order} />
          </div>
        ) : null}
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        size="sm"
        title="Cancel this order?"
        description="This cannot be undone. You can always order again."
        footer={
          <div className="flex gap-3">
            <Button variant="outline" fullWidth onClick={() => setConfirming(false)}>Keep it</Button>
            <Button variant="danger" fullWidth loading={cancelling} disabled={cancelling} onClick={handleCancel}>{cancelling ? "Cancelling" : "Cancel order"}</Button>
          </div>
        }
      >
        <p className="text-[15px] text-muted">Changed your mind about a colour or the address? Keep the order and tell us on WhatsApp, we can usually fix it.</p>
      </Modal>
    </div>
  );
}
