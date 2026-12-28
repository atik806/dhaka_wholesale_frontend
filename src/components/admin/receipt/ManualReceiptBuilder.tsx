"use client";

/* eslint-disable @next/next/no-img-element -- small catalogue thumbnails from the product CDN */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  PackageCheck,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/src/components/ui/Button";
import { DataTable, type Column } from "@/src/components/admin/DataTable";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { PageTitle, Panel, inputClass } from "@/src/components/admin/operations/shared";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { CountUp } from "@/src/components/motion/RollingNumber";
import { adminFetcher } from "@/src/lib/admin-api";
import { createCheckoutKeyStore } from "@/src/lib/order-pricing";
import { fetchProducts, fetchWhatsAppNumbers } from "@/src/lib/api";
import { DELIVERY_CHARGES, SHOP_ADDRESS, SHOP_EMAIL, SHOP_PHONE, SITE_NAME } from "@/src/lib/constants";
import {
  DELIVERY_AREAS,
  PAYMENT_LABELS,
  RECEIPT_SOURCES,
  RECENT_RECEIPTS_KEY,
  blankItem,
  blankReceipt,
  customerWhatsAppLink,
  formatReceiptDate,
  lineAmount,
  manualOrderPayload,
  orderProblems,
  parseRecentReceipts,
  receiptMessage,
  receiptProblems,
  receiptTotals,
  rememberReceipt,
  type DeliveryArea,
  type ManualReceipt,
  type ReceiptItem,
  type ReceiptSource,
} from "@/src/lib/manual-receipt";
import { formatPrice, safeImage } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import type { Product } from "@/src/types/product";
import { ReceiptDocument, type ReceiptShop } from "./ReceiptDocument";

type Paper = "A5" | "A4";

const noopSubscribe = () => () => {};

const AREA_CHARGE: Record<DeliveryArea, number> = {
  inside: DELIVERY_CHARGES.inside_dhaka,
  outside: DELIVERY_CHARGES.outside_dhaka,
  pickup: 0,
};

const SHOP_BASE: Omit<ReceiptShop, "phones" | "whatsapp"> = {
  name: SITE_NAME,
  tagline: "Quality products · Cash on delivery nationwide",
  address: SHOP_ADDRESS,
  email: SHOP_EMAIL,
  website: "dhakawholesale.com",
};

const label = "mb-1.5 block text-[13px] font-semibold text-fg";

/** "8801712345678" → "01712-345678" */
function localPhone(international: string) {
  const local = international.startsWith("880") ? international.slice(2) : international;
  return /^01\d{9}$/.test(local) ? `${local.slice(0, 5)}-${local.slice(5)}` : `+${international}`;
}

function Money({
  value,
  onChange,
  id,
  min = 0,
  ariaLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  min?: number;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">৳</span>
      <input
        id={id}
        aria-label={ariaLabel}
        type="number"
        inputMode="decimal"
        min={min}
        step="any"
        value={value === 0 ? "" : value}
        placeholder="0"
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className={`${inputClass} pl-7 tabular`}
      />
    </div>
  );
}

function CatalogueSearch({ onPick }: { onPick: (product: Product) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      fetchProducts({ search: term, includeHidden: true, limit: 8 }, controller.signal)
        .then((res) => {
          setResults(res.products);
          setOpen(true);
        })
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={box} className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        placeholder="Search shop products"
        aria-label="Search shop products"
        className="h-11 w-full rounded-full border border-line-strong bg-surface pl-11 pr-11 text-sm outline-none transition-colors placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
      {loading && query.trim().length >= 2 && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />}
      {open && query.trim().length >= 2 && !loading && (
        <ul className="enter absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-2xl bg-surface p-1.5 shadow-[0_0_0_1px_var(--line),0_22px_40px_-14px_hsl(var(--shadow-color)/0.3)] [animation-duration:.25s]">
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted">No product found. Use “Custom item” instead.</li>
          ) : (
            results.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(product);
                    setQuery("");
                    setResults([]);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-surface-2"
                >
                  <img src={safeImage(product.images)} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-surface-3 object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{product.name}</span>
                    <span className="block text-[13px] text-muted">{product.category}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular text-fg">{formatPrice(product.price)}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** A receipt line linked to a shop product; a single option is pre-chosen. */
function shopItem(product: Product): ReceiptItem {
  const sizes = product.variants?.sizes?.filter(Boolean) ?? [];
  const colors = product.variants?.colors?.map((c) => c.name).filter(Boolean) ?? [];
  return {
    ...blankItem(),
    name: product.name,
    unitPrice: product.price,
    productId: product.id,
    sizes,
    colors,
    size: sizes.length === 1 ? sizes[0] : undefined,
    color: colors.length === 1 ? colors[0] : undefined,
  };
}

function ItemRow({
  item,
  index,
  canRemove,
  onChange,
  onRemove,
}: {
  item: ReceiptItem;
  index: number;
  canRemove: boolean;
  onChange: (patch: Partial<ReceiptItem>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="enter rounded-xl bg-surface-2 p-3 [animation-duration:.4s] sm:p-4">
      <div className="flex items-start gap-2">
        <span className="tabular mt-3 w-5 shrink-0 text-center text-[13px] font-semibold text-muted">{index + 1}</span>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr]">
          <input
            value={item.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Product name"
            aria-label={`Product ${index + 1} name`}
            className={`${inputClass} col-span-2 sm:col-span-1`}
          />
          <input
            value={item.variant}
            onChange={(e) => onChange({ variant: e.target.value })}
            placeholder={item.productId ? "Extra detail (optional)" : "Colour / size (optional)"}
            aria-label={`Product ${index + 1} ${item.productId ? "extra detail" : "colour or size"}`}
            className={`${inputClass} col-span-2 sm:col-span-1`}
          />
          {!!item.colors?.length && (
            <select
              value={item.color ?? ""}
              onChange={(e) => onChange({ color: e.target.value || undefined })}
              aria-label={`Product ${index + 1} colour`}
              className={`${inputClass} col-span-2 sm:col-span-1 ${item.color ? "" : "text-muted"}`}
            >
              <option value="">Choose colour…</option>
              {item.colors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          {!!item.sizes?.length && (
            <select
              value={item.size ?? ""}
              onChange={(e) => onChange({ size: e.target.value || undefined })}
              aria-label={`Product ${index + 1} size`}
              className={`${inputClass} col-span-2 sm:col-span-1 ${item.size ? "" : "text-muted"}`}
            >
              <option value="">Choose size…</option>
              {item.sizes.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          )}
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] text-muted">Qty</span>
            <input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={item.quantity || ""}
              onChange={(e) => onChange({ quantity: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              aria-label={`Product ${index + 1} quantity`}
              className={`${inputClass} tabular`}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="whitespace-nowrap text-[13px] text-muted">Price</span>
            <div className="flex-1">
              <Money value={item.unitPrice} onChange={(unitPrice) => onChange({ unitPrice })} ariaLabel={`Product ${index + 1} price`} />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove product ${index + 1}`}
          className="flex h-11 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:invisible"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-3 flex items-center justify-between gap-2 pl-7 text-[13px] text-muted">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${
            item.productId ? "bg-success-soft text-success" : "bg-surface-3 text-muted"
          }`}
          title={item.productId ? "Stock is updated when saved as an order" : "Printed on the receipt only"}
        >
          {item.productId ? "Shop product" : "Custom item"}
        </span>
        <span>
        Amount <span className="font-semibold tabular text-fg">{formatPrice(lineAmount(item))}</span>
        </span>
      </p>
    </div>
  );
}

export function ManualReceiptBuilder() {
  const { addToast } = useToast();
  const [receipt, setReceipt] = useState<ManualReceipt>(() => blankReceipt(new Date(), AREA_CHARGE.inside));
  const [paper, setPaper] = useState<Paper>("A5");
  const [phones, setPhones] = useState<string[]>([]);
  // null until this session changes the list; until then read what the browser stored.
  const [savedList, setRecent] = useState<ManualReceipt[] | null>(null);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const recent = savedList ?? (mounted ? parseRecentReceipts(localStorage.getItem(RECENT_RECEIPTS_KEY)) : []);
  const [showErrors, setShowErrors] = useState(false);
  const [showOrderErrors, setShowOrderErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  // One key per save attempt: a retry of the same receipt replays the first
  // order instead of recording the sale twice.
  const [orderKeys] = useState(() => createCheckoutKeyStore());

  useEffect(() => {
    const controller = new AbortController();
    fetchWhatsAppNumbers(controller.signal)
      .then((settings) => setPhones(settings.numbers.map((n) => localPhone(n.number))))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const shop = useMemo<ReceiptShop>(
    () => ({ ...SHOP_BASE, phones: [`${SHOP_PHONE.slice(0, 5)}-${SHOP_PHONE.slice(5)}`], whatsapp: phones }),
    [phones],
  );
  const totals = receiptTotals(receipt);
  const problems = receiptProblems(receipt);
  const saveProblems = orderProblems(receipt);
  const alertList = showOrderErrors ? saveProblems : showErrors ? problems : [];

  const set = useCallback(<K extends keyof ManualReceipt>(key: K, value: ManualReceipt[K]) => {
    setReceipt((r) => ({ ...r, [key]: value }));
  }, []);

  const updateItem = (id: string, patch: Partial<ReceiptItem>) =>
    setReceipt((r) => ({ ...r, items: r.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));

  const addItem = (item: ReceiptItem) =>
    setReceipt((r) => {
      // Fill the first empty row before adding another one.
      const empty = r.items.findIndex((i) => !i.name.trim());
      if (empty === -1) return { ...r, items: [...r.items, item] };
      const items = [...r.items];
      items[empty] = { ...item, id: items[empty].id };
      return { ...r, items };
    });

  const remember = (current: ManualReceipt) => {
    const next = rememberReceipt(recent, current);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_RECEIPTS_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: printing still works.
    }
  };

  const ready = () => {
    if (problems.length === 0) return true;
    setShowErrors(true);
    addToast(problems[0], "error");
    return false;
  };

  const clean = (r: ManualReceipt): ManualReceipt => ({ ...r, items: r.items.filter((i) => i.name.trim()) });

  const handlePrint = () => {
    if (!ready()) return;
    remember(clean(receipt));
    window.print();
  };

  const handleWhatsApp = () => {
    if (!ready()) return;
    const link = customerWhatsAppLink(receipt, SITE_NAME);
    if (!link) return;
    remember(clean(receipt));
    window.open(link, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    if (!ready()) return;
    try {
      await navigator.clipboard.writeText(receiptMessage(receipt, SITE_NAME));
      remember(clean(receipt));
      addToast("Receipt text copied. Paste it in Messenger or Facebook.", "success");
    } catch {
      addToast("Couldn't copy. Select the text manually.", "error");
    }
  };

  const handleSaveOrder = async () => {
    if (receipt.orderId || saving) return;
    if (saveProblems.length > 0) {
      setShowOrderErrors(true);
      addToast(saveProblems[0], "error");
      return;
    }
    setShowOrderErrors(false);
    setSaving(true);
    try {
      const body = manualOrderPayload(receipt, "");
      const key = orderKeys.keyFor(JSON.stringify(body));
      const res = await adminFetcher<{ id: string }>("/admin/orders/manual", {
        method: "POST",
        body: JSON.stringify({ ...body, idempotency_key: key }),
      });
      const orderId = res.data?.id;
      if (!orderId) throw new Error("The server didn't return the new order.");
      orderKeys.reset();
      setReceipt((r) => ({ ...r, orderId }));
      remember({ ...clean(receipt), orderId });
      addToast(`Saved as order #${orderId.slice(0, 8).toUpperCase()}`, "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Couldn't save the order. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleNew = () => {
    setReceipt(blankReceipt(new Date(), AREA_CHARGE.inside));
    orderKeys.reset();
    setShowErrors(false);
    setShowOrderErrors(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openRecent = (saved: ManualReceipt) => {
    setReceipt({ ...saved, items: saved.items.length ? saved.items : [blankItem()] });
    orderKeys.reset();
    setShowErrors(false);
    setShowOrderErrors(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearRecent = () => {
    setRecent([]);
    localStorage.removeItem(RECENT_RECEIPTS_KEY);
  };

  const printCss = `
#dw-print-root{display:none}
@page{size:${paper} portrait;margin:${paper === "A5" ? "6mm" : "12mm"}}
@media print{
  body>*:not(#dw-print-root){display:none!important}
  #dw-print-root{display:block!important}
  html,body{background:#fff!important}
  #dw-print-root .dw-receipt{box-shadow:none!important;border-radius:0!important}
  #dw-print-root .dw-receipt,#dw-print-root .dw-receipt *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;

  const recentColumns: Column<ManualReceipt>[] = [
    { key: "number", label: "Receipt", render: (saved) => <span className="font-mono text-[13px]">{saved.number}{saved.orderId && <StatusBadge status="paid" label="Order" className="ml-2 font-sans" />}</span> },
    { key: "date", label: "Date", render: (saved) => <span className="whitespace-nowrap text-muted">{formatReceiptDate(saved.date)}</span> },
    { key: "customer", label: "Customer", render: (saved) => <><span className="block font-semibold text-fg">{saved.customerName}</span><span className="tabular text-[13px] text-muted">{saved.phone}</span></> },
    { key: "source", label: "Via", render: (saved) => <span className="text-muted">{RECEIPT_SOURCES[saved.source] ?? "Other"}</span> },
    { key: "total", label: "Total", end: true, render: (saved) => <span className="tabular font-bold">{formatPrice(receiptTotals(saved).total)}</span> },
    { key: "open", label: "", end: true, render: (saved) => <Button variant="outline" size="sm" onClick={() => openRecent(saved)}>Open</Button> },
  ];

  return (
    <div>
      <style>{printCss}</style>

      <PageTitle title="Manual Receipt" description="For orders by phone, Messenger, WhatsApp or in person. Set any price, then print it or send it.">
        <Button variant="outline" onClick={handleNew}><RotateCcw className="h-4 w-4" />New receipt</Button>
      </PageTitle>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
        {/* Form */}
        <div className="min-w-0 space-y-6">
          <Panel title="Customer">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="r-name" className={label}>Name *</label>
                <input id="r-name" value={receipt.customerName} onChange={(e) => set("customerName", e.target.value)} placeholder="Customer's name" className={inputClass} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="r-phone" className={label}>Mobile number *</label>
                <input id="r-phone" type="tel" inputMode="tel" value={receipt.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" className={`${inputClass} tabular`} autoComplete="off" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="r-address" className={label}>Address / location {receipt.area !== "pickup" && "*"}</label>
                <textarea id="r-address" rows={2} value={receipt.address} onChange={(e) => set("address", e.target.value)} placeholder="House, road, area, district" className={`${inputClass} resize-y`} />
              </div>
              <div>
                <label htmlFor="r-area" className={label}>Delivery</label>
                <select
                  id="r-area"
                  value={receipt.area}
                  onChange={(e) => {
                    const area = e.target.value as DeliveryArea;
                    setReceipt((r) => ({ ...r, area, delivery: AREA_CHARGE[area] }));
                  }}
                  className={inputClass}
                >
                  {Object.entries(DELIVERY_AREAS).map(([value, text]) => (
                    <option key={value} value={value}>{text} ({formatPrice(AREA_CHARGE[value as DeliveryArea])})</option>
                  ))}
                </select>
              </div>
              <div>
                <span className={label}>Order came via</span>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Order came via">
                  {Object.entries(RECEIPT_SOURCES).map(([value, text]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={receipt.source === value}
                      onClick={() => set("source", value as ReceiptSource)}
                      className={`h-9 rounded-full px-3.5 text-[13px] font-semibold transition duration-200 active:scale-95 ${
                        receipt.source === value
                          ? "bg-picked text-picked-fg"
                          : "bg-surface-3 text-muted hover:text-fg"
                      }`}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            title="Products"
            action={
              <Button variant="outline" size="sm" onClick={() => addItem(blankItem())}>
                <Plus className="h-4 w-4" /> Custom item
              </Button>
            }
          >
            <CatalogueSearch
              onPick={(product) =>
                addItem(shopItem(product))
              }
            />
            <p className="-mt-2 text-[13px] text-muted">Pick from the shop to fill the name and price, then change the price if you agreed another one.</p>
            <div className="space-y-2.5">
              {receipt.items.map((item, index) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  index={index}
                  canRemove={receipt.items.length > 1}
                  onChange={(patch) => updateItem(item.id, patch)}
                  onRemove={() => setReceipt((r) => ({ ...r, items: r.items.filter((i) => i.id !== item.id) }))}
                />
              ))}
            </div>
          </Panel>

          <Panel title="Money">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="r-delivery" className={label}>Delivery charge</label>
                <Money id="r-delivery" value={receipt.delivery} onChange={(v) => set("delivery", v)} />
              </div>
              <div>
                <label htmlFor="r-discount" className={label}>Discount</label>
                <Money id="r-discount" value={receipt.discount} onChange={(v) => set("discount", v)} />
              </div>
              <div>
                <label htmlFor="r-advance" className={label}>Paid in advance</label>
                <Money id="r-advance" value={receipt.advance} onChange={(v) => set("advance", v)} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-surface-2 px-4 py-3.5 text-sm">
              <span className="text-muted">
                Total <CountUp value={formatPrice(totals.total)} className="ml-1 text-xl font-bold text-fg" />
              </span>
              <span className="text-muted">
                {totals.status === "paid" ? "Fully paid" : "Collect on delivery"}{" "}
                <CountUp value={formatPrice(totals.due)} className={`ml-1 text-xl font-bold ${totals.status === "paid" ? "text-success" : "text-danger"}`} />
              </span>
              <span className="rounded-full bg-surface-3 px-3 py-1.5 text-xs font-semibold leading-none text-fg">{PAYMENT_LABELS[totals.status]}</span>
            </div>
          </Panel>

          <Panel title="On the receipt">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="r-number" className={label}>Receipt no.</label>
                <input id="r-number" value={receipt.number} onChange={(e) => set("number", e.target.value)} className={`${inputClass} tabular`} />
              </div>
              <div>
                <label htmlFor="r-date" className={label}>Date</label>
                <input id="r-date" type="date" value={receipt.date} onChange={(e) => set("date", e.target.value)} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="r-note" className={label}>Note on receipt (optional)</label>
                <textarea id="r-note" rows={2} value={receipt.note} onChange={(e) => set("note", e.target.value)} placeholder="e.g. Deliver after 5 pm · Gift wrap" className={`${inputClass} resize-y`} />
              </div>
            </div>
          </Panel>

          {alertList.length > 0 && (
            <ul className="enter space-y-1 rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
              {alertList.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Preview + actions */}
        <div className="min-w-0 space-y-4 xl:sticky xl:top-22">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex gap-1 rounded-full bg-surface-3 p-1" role="radiogroup" aria-label="Paper size">
              {(["A5", "A4"] as Paper[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={paper === size}
                  onClick={() => setPaper(size)}
                  className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors duration-300 ${paper === size ? "bg-picked text-picked-fg" : "text-muted hover:text-fg"}`}
                >
                  {size} paper
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy} title="Copy as text for Messenger or Facebook">
                <Copy className="h-4 w-4" /> Copy text
              </Button>
              <Button variant="outline" size="sm" onClick={handleWhatsApp} title="Send this receipt to the customer on WhatsApp">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </Button>
              <Button variant="secondary" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4" /> Print / PDF
              </Button>
            </div>
          </div>
          {receipt.orderId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 enter rounded-2xl bg-success-soft px-5 py-4 text-sm" role="status">
              <span className="flex items-start gap-2 text-fg">
                <DrawnCheck className="h-5 w-5 shrink-0 text-success" />
                <span>
                  <span className="font-semibold">Saved as order #{receipt.orderId.slice(0, 8).toUpperCase()}</span>
                  <span className="block text-[13px] text-muted">
                    You find it in Orders, and stock went down. Changes here only change the paper.
                  </span>
                </span>
              </span>
              <Link
                href={`/admin/orders/${receipt.orderId}`}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-link hover:text-link-hover"
              >
                Open order <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-4 shadow-[0_0_0_1px_var(--line)]">
              <p className="min-w-0 flex-1 basis-56 text-[13px] text-muted">
                Save it as an order too, so it counts in Orders, reports and stock.
              </p>
              <Button size="sm" onClick={handleSaveOrder} loading={saving} disabled={saving}>
                <PackageCheck className="h-4 w-4" /> Save as order
              </Button>
            </div>
          )}
          <div className="rounded-2xl bg-surface-3 p-3 sm:p-5">
            <ReceiptDocument receipt={receipt} shop={shop} className="mx-auto max-w-[560px] rounded-md shadow-lg max-sm:w-[540px] max-sm:[zoom:.6] max-[374px]:[zoom:.48]" />
          </div>
          <p className="text-center text-[13px] text-muted">
            To save a PDF, click Print and choose “Save as PDF”.
          </p>
        </div>
      </div>

      {recent.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="text-xl font-semibold text-fg">Recent receipts</h2>
            <button type="button" onClick={clearRecent} className="link-draw text-sm font-semibold text-muted hover:text-danger">Clear list</button>
            <p className="w-full text-sm text-muted">Kept in this browser only.</p>
          </div>
          <DataTable<ManualReceipt>
            columns={recentColumns}
            data={recent}
            keyExtractor={(saved) => saved.number}
            mobileCard={(saved) => (
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-fg">{saved.customerName}</p>
                  <p className="tabular text-[13px] text-muted">{saved.phone}, {formatReceiptDate(saved.date)}</p>
                  <p className="tabular mt-1 font-bold">{formatPrice(receiptTotals(saved).total)}{saved.orderId && <StatusBadge status="paid" label="Order" className="ml-2" />}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => openRecent(saved)}>Open</Button>
              </div>
            )}
          />
        </section>
      )}

      {mounted &&
        createPortal(
          <div id="dw-print-root">
            <ReceiptDocument receipt={clean(receipt)} shop={shop} />
          </div>,
          document.body,
        )}
    </div>
  );
}
