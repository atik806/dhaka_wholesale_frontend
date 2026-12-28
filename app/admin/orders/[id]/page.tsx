"use client";

import { OrderOperationsPanel } from "@/src/components/admin/operations/OrderOperationsPanel";
import { useAdminAccess } from "@/src/components/admin/operations/AccessContext";
import { can } from "@/src/lib/operations-api";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Archive, Download, MessageSquareText, Phone, ReceiptText } from "lucide-react";
import Link from "next/link";
import { OrderProgress } from "@/src/components/account/OrderProgress";
import { BackLink, Field, Nothing, Panel, Row, Rows, dateTime, inputClass, labelFor } from "@/src/components/admin/operations/shared";
import { WhatsAppIcon } from "@/src/components/layout/ChatButtons";
import { Button, buttonClasses } from "@/src/components/ui/Button";
import Image from "@/src/components/ui/Image";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { normalizeWhatsAppNumber } from "@/src/lib/whatsapp";
import {
  fetchOrder,
  updatePaymentStatus,
  deleteOrder,
} from "@/src/lib/admin-api";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { useToast } from "@/src/providers/ToastProvider";
import { formatPrice, formatDate, safeImage, cn } from "@/src/lib/utils";
import { orderDiscountLines } from "@/src/lib/order-pricing";
import { manualOrderInfo } from "@/src/lib/manual-receipt";
import { SITE_NAME } from "@/src/lib/constants";
import type { Order } from "@/src/lib/admin-api";
import { nextPaymentStatuses } from "@/src/lib/order-status";

const KNOWN_ADDRESS_KEYS = ["firstName", "lastName", "phone", "email", "address", "city", "zipCode", "order_note", "manual_order"];

export default function OrderDetailPage() {
  const { permissions } = useAdminAccess();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { confirm, dialog } = useConfirm();
  const { addToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchOrder(id);
        if (active) setOrder(data);
      } catch (err) {
        if (active)
          setError(err instanceof Error ? err.message : "Failed to load order");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownloadReceipt = useCallback(async () => {
    if (!order) return;
    try {
      const { jsPDF } = await import("jspdf");
      const addr = order.shipping_address as Record<string, string> | undefined;
      const customerName =
        addr?.firstName && addr?.lastName
          ? `${addr.firstName} ${addr.lastName}`
          : order.profiles?.name || "—";
      const customerEmail = addr?.email || order.profiles?.email || "—";

      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = 210;
      const margin = 20;
      const y0 = 20;
      let y = y0;

      const bold = (text: string, size = 12) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(size);
        doc.text(text, margin, y);
      };
      const normal = (text: string, size = 10) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(size);
        doc.text(text, margin, y);
      };
      const line = () => {
        y += 2;
        doc.setDrawColor(200);
        doc.line(margin, y, pageW - margin, y);
        y += 4;
      };

      bold(SITE_NAME, 20);
      y += 8;
      bold("RECEIPT", 16);
      y += 8;
      line();

      normal(`Order #${order.id.slice(0, 8).toUpperCase()}`, 11);
      y += 5;
      normal(`Date: ${formatDate(order.created_at)}`, 10);
      y += 6;

      bold("Customer", 11);
      y += 5;
      normal(`Name: ${customerName}`, 10);
      y += 4;
      normal(`Email: ${customerEmail}`, 10);
      y += 4;
      if (addr?.phone) {
        normal(`Phone: ${addr.phone}`, 10);
        y += 4;
      }
      y += 2;

      bold("Shipping Address", 11);
      y += 5;
      if (addr) {
        normal(`${addr.firstName || ""} ${addr.lastName || ""}`, 10);
        y += 4;
        normal(addr.address || "", 10);
        y += 4;
        normal(`${addr.city || ""} ${addr.zipCode || ""}`, 10);
        y += 4;
      }
      y += 2;

      if (addr?.order_note) {
        bold("Customer message", 11);
        y += 5;
        const note = /[^\x00-\x7F]/.test(addr.order_note)
          ? "See the order page in admin (the message uses characters this PDF can't print)."
          : addr.order_note;
        for (const row of doc.splitTextToSize(
          note,
          pageW - margin * 2,
        ) as string[]) {
          normal(row, 10);
          y += 4;
        }
        y += 2;
      }

      bold("Payment", 11);
      y += 5;
      normal(`Method: ${order.payment_method.toUpperCase()}`, 10);
      y += 4;
      normal(`Status: ${order.payment_status.toUpperCase()}`, 10);
      y += 6;
      line();

      // Items table header
      const col1 = margin;
      const col2 = 100;
      const col3 = 140;
      const col4 = 170;
      const rowH = 6;

      bold("Items", 11);
      y += 5;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("Product", col1, y);
      doc.text("Price", col2, y);
      doc.text("Qty", col3, y);
      doc.text("Subtotal", col4, y);
      y += 4;
      doc.setDrawColor(200);
      doc.line(margin, y, pageW - margin, y);
      y += 3;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      order.order_items?.forEach((item) => {
        const name =
          item.product_name.length > 40
            ? item.product_name.slice(0, 38) + ".."
            : item.product_name;
        if (y > 270) {
          doc.addPage();
          y = y0;
        }
        doc.text(name, col1, y, { maxWidth: col2 - col1 - 2 });
        doc.text(formatPrice(item.price), col2, y);
        doc.text(String(item.quantity), col3, y);
        doc.text(formatPrice(item.price * item.quantity), col4, y, {
          align: "right",
        });
        y += rowH;
      });

      y += 2;
      line();

      // Totals
      const totalX = col2;
      const labelX = totalX;
      const valueX = col4;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      for (const discountLine of orderDiscountLines(order)) {
        doc.text(discountLine.label, labelX, y);
        doc.text(
          discountLine.amount < 0
            ? `-${formatPrice(-discountLine.amount)}`
            : formatPrice(discountLine.amount),
          valueX,
          y,
          { align: "right" },
        );
        y += 5;
      }
      doc.text("Subtotal", labelX, y);
      doc.text(formatPrice(order.subtotal), valueX, y, { align: "right" });
      y += 5;
      doc.text("Shipping", labelX, y);
      doc.text(formatPrice(order.shipping_cost), valueX, y, { align: "right" });
      y += 5;
      doc.text("Tax", labelX, y);
      doc.text(formatPrice(order.tax), valueX, y, { align: "right" });
      y += 5;
      doc.setFont("helvetica", "bold");
      doc.text("Total", labelX, y);
      doc.text(formatPrice(order.total), valueX, y, { align: "right" });

      y += 12;
      line();
      y += 4;
      normal(`Order Status: ${order.status.toUpperCase()}`, 9);
      y += 4;
      normal(`Thank you for shopping with ${SITE_NAME}!`, 9);

      const fileName = `receipt-${order.id.slice(0, 8)}.pdf`;
      doc.save(fileName);
    } catch {
      addToast("Failed to generate receipt", "error");
    }
  }, [order, addToast]);

  const handlePaymentStatusChange = async (newStatus: string) => {
    if (!order || order.payment_status === newStatus) return;
    setUpdating(true);
    try {
      const updated = await updatePaymentStatus(order.id, newStatus);
      setOrder(updated);
      addToast("Payment status updated", "success");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to update payment status",
        "error",
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!order) return;
    const ok = await confirm(
      "Archive this order?",
      "A pending order is cancelled and its stock goes back on the shelf. The history stays.",
      { confirmLabel: "Archive", danger: true },
    );
    if (!ok) return;
    setUpdating(true);
    try {
      await deleteOrder(order.id);
      addToast("Order archived", "success");
      router.push("/admin/orders");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to archive order",
        "error",
      );
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-label="Loading the order" className="space-y-6">
        <Skeleton className="h-11 w-72" />
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"><Skeleton className="h-96 rounded-2xl" /><Skeleton className="h-96 rounded-2xl" /></div>
      </div>
    );
  }

  if (error || !order) {
    return <Nothing title="This order could not be loaded" description={error || "It may have been archived."}><Link href="/admin/orders" className={buttonClasses({ variant: "outline" })}>Back to orders</Link></Nothing>;
  }

  const address = order.shipping_address || {};
  const manual = manualOrderInfo(order.shipping_address);
  const customer = [address.firstName, address.lastName].filter(Boolean).join(" ") || order.profiles?.name || "No name given";
  const email = address.email || order.profiles?.email;
  const whatsapp = address.phone ? normalizeWhatsAppNumber(address.phone) : null;
  // Anything else saved with the address (older orders, other forms) is still shown.
  const extra = Object.entries(address).filter(([key, value]) => !KNOWN_ADDRESS_KEYS.includes(key) && value && typeof value !== "object");
  const nextPayments = nextPaymentStatuses(order.payment_status, order.status).filter((s) => s !== "refunded");
  const contactButton = buttonClasses({ variant: "outline", size: "sm", className: "h-11! flex-1" });
  const money = (label: string, amount: number) => (
    <div key={label} className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cn("tabular font-semibold", amount < 0 ? "text-success" : "text-fg")}>{amount < 0 ? `−${formatPrice(-amount)}` : formatPrice(amount)}</dd>
    </div>
  );

  return (
    <div>
      {dialog}
      <BackLink href="/admin/orders">All orders</BackLink>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold leading-tight text-fg">Order <span className="font-mono text-[0.85em] tracking-normal">#{order.id.slice(0, 8)}</span></h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="tabular mr-1 text-[15px] text-muted">{dateTime(order.created_at)}</span>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} label={order.payment_status === "pending" ? "Not paid" : undefined} />
          </div>
        </div>
        <Button variant="outline" onClick={handleDownloadReceipt}><Download className="h-4 w-4" />Receipt</Button>
      </div>

      <Panel className="mb-6"><OrderProgress staff status={order.status} /></Panel>

          {address.order_note && (
            <div className="enter mb-6 flex items-start gap-3.5 rounded-2xl bg-accent-soft p-5">
              <MessageSquareText className="mt-0.5 h-5 w-5 shrink-0 text-accent-text" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-fg">Customer message</h2>
                <p className="mt-0.5 whitespace-pre-line break-words text-[15px] text-fg">{address.order_note}</p>
              </div>
            </div>
          )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <aside className="min-w-0 space-y-6 xl:order-last xl:sticky xl:top-22">
          <Panel title={customer}>
            <div className="space-y-1 break-words text-[15px] leading-relaxed text-fg">
              {address.address && <p>{address.address}</p>}
              {(address.city || address.zipCode) && <p>{[address.city, address.zipCode].filter(Boolean).join(", ")}</p>}
              {address.phone && <p className="tabular font-semibold">{address.phone}</p>}
              {email && <p className="break-all text-muted">{email}</p>}
              {extra.map(([key, value]) => <p key={key} className="text-muted">{labelFor(key)}: {String(value)}</p>)}
            </div>
            {address.phone && (
              <div className="flex gap-2.5">
                <a href={`tel:${address.phone}`} className={contactButton}><Phone className="h-4 w-4" />Call</a>
                {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className={contactButton}><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>}
              </div>
            )}
          </Panel>

          <Panel title="Payment">
            <Field label="Payment status">
              <select
                value={order.payment_status}
                onChange={(e) => handlePaymentStatusChange(e.target.value)}
                disabled={updating || !can(permissions, "refunds.complete") || nextPayments.length === 0}
                className={inputClass}
              >
                <option value={order.payment_status} disabled>{order.payment_status === "pending" ? "Not paid yet" : labelFor(order.payment_status)}</option>
                {nextPayments.map((s) => <option key={s} value={s}>{s === "paid" ? "Paid (cash collected)" : labelFor(s)}</option>)}
              </select>
            </Field>
            <p className="text-sm text-muted">{order.payment_method === "cod" ? "Cash on delivery" : labelFor(order.payment_method)}. The order status changes through review and delivery.</p>
          </Panel>

        </aside>

        <div className="min-w-0 space-y-6">
          {manual && (
            <Panel>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <ReceiptText className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-semibold text-fg">Manual order · via {manual.source}</h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Entered from Manual Receipt
                      {manual.receiptNumber && <> · Receipt {manual.receiptNumber}</>}
                      {manual.area && <> · {manual.area}</>}
                    </p>
                  </div>
                </div>
                {manual.advance > 0 && (
                  <div className="tabular text-sm sm:text-right">
                    <p className="text-muted">Paid in advance <span className="font-semibold text-fg">{formatPrice(manual.advance)}</span></p>
                    <p className="text-muted">Collect on delivery <span className="font-semibold text-fg">{formatPrice(Math.max(0, Number(order.total) - manual.advance))}</span></p>
                  </div>
                )}
              </div>
            </Panel>
          )}

          <OrderOperationsPanel
            order={order}
            onChanged={() => {
              void fetchOrder(id)
                .then(setOrder)
                .catch(() => {});
            }}
          >
            <Panel title="Items to pack">
              <Rows>
                {(order.order_items ?? []).map((item, i) => (
                  <Row key={item.id} index={i}>
                    <div className="flex items-center gap-4">
                      <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                        <Image src={safeImage(item.product_image ? [item.product_image] : undefined)} alt="" fill sizes="64px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg">{item.product_name}</span>
                        <span className="tabular mt-1 block text-sm text-muted">
                          <strong className="text-fg">{item.quantity} ×</strong> {formatPrice(item.price)}
                          {[item.selected_size, item.selected_color].filter(Boolean).map((choice) => <strong key={choice} className="ml-2 rounded-full bg-surface-3 px-2.5 py-0.5 text-xs text-fg">{choice}</strong>)}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[15px] font-bold text-price">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  </Row>
                ))}
              </Rows>
              {!order.order_items?.length && <p className="text-sm text-muted">No items were saved with this order.</p>}
              <dl className="ml-auto w-full max-w-xs space-y-2 text-[15px]">
                {orderDiscountLines(order).map((line) => money(line.label, line.amount))}
                {money("Subtotal", order.subtotal)}
                {money("Delivery", order.shipping_cost)}
                {order.tax > 0 && money("Tax", order.tax)}
                <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
                  <dt className="font-bold text-fg">Total</dt>
                  <dd className="tabular text-2xl font-bold text-price">{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </Panel>
          </OrderOperationsPanel>
          {can(permissions, "*") && (
            <Button variant="ghost" fullWidth onClick={handleDelete} disabled={updating} className="text-danger! hover:bg-danger-soft!"><Archive className="h-4 w-4" />Archive this order</Button>
          )}
        </div>
      </div>
    </div>
  );
}
