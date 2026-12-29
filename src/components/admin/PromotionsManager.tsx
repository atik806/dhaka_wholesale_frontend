"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Plus, Trash2, X } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { Button } from "@/src/components/ui/Button";
import { StatusBadge } from "./StatusBadge";
import { CheckTile, Nothing, Panel, Row, Rows, dateTime, inputClass, sideDialog } from "./operations/shared";
import { OfferProductPicker } from "./OfferProductPicker";
import { useConfirm } from "./ConfirmDialog";
import { adminFetcher } from "@/src/lib/admin-api";
import { fetchProducts } from "@/src/lib/api";
import { dhakaInputToIso, getOfferStatus, promotionSaveRequest, toDhakaInputValue, type ComboDeal, type Coupon, type PromotionConfig } from "@/src/lib/offers";
import { formatPrice, safeImage } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import type { Product } from "@/src/types/product";

const labelClass = "block text-[13px] font-semibold text-fg";
const hintClass = "mt-1.5 block text-[13px] font-normal text-muted";

/** "10% off orders from ৳500, up to ৳100" */
const couponText = (coupon: Coupon) =>
  (coupon.type === "percentage" ? `${coupon.value}% off` : `${formatPrice(coupon.value)} off`) +
  (coupon.minimum_spend ? ` orders from ${formatPrice(coupon.minimum_spend)}` : " every order") +
  (coupon.maximum_discount !== null ? `, up to ${formatPrice(coupon.maximum_discount)}` : "");

function EditorDialog({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    const focus = document.activeElement;
    const overflow = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => { node?.close(); document.body.style.overflow = overflow; if (focus instanceof HTMLElement && focus.isConnected) focus.focus(); };
  }, []);
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} aria-label="Edit promotion" className={sideDialog}>{children}</dialog>;
}

export function PromotionsManager({ kind, config, onUpdate }: {
  kind: "combos" | "coupons";
  config: PromotionConfig;
  onUpdate: () => Promise<void>;
}) {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [combo, setCombo] = useState<ComboDeal | null>(null);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [newCoupon, setNewCoupon] = useState(false);
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [products, setProducts] = useState<Record<string, Product>>({});
  const [productError, setProductError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const entries = kind === "combos" ? config.combos : config.coupons;
  const editor = combo ?? coupon;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const ids = [...new Set(config.combos.flatMap((item) => item.products.map((line) => line.product_id)))];
    if (!ids.length) return;
    (async () => {
      try {
        const pages = await Promise.all(Array.from({ length: Math.ceil(ids.length / 100) }, (_, index) => fetchProducts({ ids: ids.slice(index * 100, index * 100 + 100), limit: 100 }, controller.signal)));
        if (!controller.signal.aborted) { setProducts(Object.fromEntries(pages.flatMap((page) => page.products).map((product) => [product.id, product]))); setProductError(false); }
      } catch { if (!controller.signal.aborted) setProductError(true); }
    })();
    return () => controller.abort();
  }, [config.combos]);

  const open = (value?: ComboDeal | Coupon) => {
    const start = new Date(); start.setSeconds(0, 0);
    const end = new Date(start.getTime() + 7 * 86_400_000);
    const window = { id: crypto.randomUUID(), enabled: true, starts_at: start.toISOString(), ends_at: end.toISOString() };
    if (kind === "combos") { setCombo(value ? value as ComboDeal : { ...window, title: "", price: 0, products: [] }); setCoupon(null); }
    else { setCoupon(value ? value as Coupon : { ...window, code: "", type: "percentage", value: 10, minimum_spend: 0, maximum_discount: null, max_redemptions: null, per_customer_limit: null }); setCombo(null); setNewCoupon(!value); }
    setStarts(toDhakaInputValue(value?.starts_at ?? window.starts_at));
    setEnds(toDhakaInputValue(value?.ends_at ?? window.ends_at));
    setFormError("");
  };
  const close = () => { if (!saving) { setCombo(null); setCoupon(null); setPickerOpen(false); } };
  const put = (value: ComboDeal | Coupon) => {
    const { body, version } = promotionSaveRequest(value);
    return adminFetcher(`/offers/${kind}`, { method: "PUT", headers: { "X-Expected-Version": version }, body: JSON.stringify(body) });
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editor) return;
    const startsAt = dhakaInputToIso(starts);
    const endsAt = dhakaInputToIso(ends);
    if (!startsAt || !endsAt || Date.parse(endsAt) <= Date.parse(startsAt)) { setFormError("End must be after start."); return; }
    if (combo && combo.products.length < 2) { setFormError("Add at least two different products to the combo."); return; }
    setSaving(true); setFormError("");
    try {
      await put({ ...editor, starts_at: startsAt, ends_at: endsAt });
      await onUpdate();
      setCombo(null); setCoupon(null);
      addToast(combo ? "Combo deal saved" : "Coupon saved", "success");
    } catch (error) { setFormError(error instanceof Error ? error.message : "This was not saved. Try again."); }
    finally { setSaving(false); }
  };
  const toggle = async (value: ComboDeal | Coupon) => {
    setSaving(true);
    try { await put({ ...value, enabled: !value.enabled }); await onUpdate(); addToast(value.enabled ? "Paused" : "Active again", "success"); }
    catch (error) { addToast(error instanceof Error ? error.message : "Nothing changed. Try again.", "error"); }
    finally { setSaving(false); }
  };
  const remove = async (value: ComboDeal | Coupon) => {
    const title = "title" in value ? value.title : value.code;
    if (!await confirm(`Delete ${title}?`, "New orders will not get it any more. Orders already placed keep their price.", { confirmLabel: "Delete", danger: true })) return;
    setSaving(true);
    try { await adminFetcher(`/offers/${kind}/${value.id}`, { method: "DELETE" }); await onUpdate(); addToast(`${title} deleted`, "success"); }
    catch (error) { addToast(error instanceof Error ? error.message : "It was not deleted", "error"); }
    finally { setSaving(false); }
  };
  const totalOf = (deal: ComboDeal) => deal.products.reduce((sum, line) => sum + (products[line.product_id]?.basePrice ?? products[line.product_id]?.price ?? 0) * line.quantity, 0);
  const normalTotal = combo ? totalOf(combo) : 0;
  const isCombos = kind === "combos";
  const nameOf = (id: string) => products[id]?.name ?? (productError ? "Product not found" : "Loading");
  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); addToast(`${code} copied`, "success"); }
    catch { addToast("The code could not be copied", "error"); }
  };

  return (
    <Panel title={isCombos ? "Combo deals" : "Coupon codes"} description={isCombos ? "One price for a few products together. It applies by itself in the cart; when two combos fit, the bigger saving wins." : "Customers type these at checkout. The shop never shows them, so you decide who gets one."}>
      {dialog}
      <div className="flex"><Button onClick={() => open()} disabled={saving} className="sheen"><Plus className="h-4 w-4" />{isCombos ? "Add combo deal" : "Add coupon"}</Button></div>
      {!entries.length ? <Nothing title={isCombos ? "No combos yet" : "No coupons yet"} description={isCombos ? "Put a clip and a scrunchie together for one lower price." : "Make a code and share it in a post or a message."} drawing={isCombos ? "bag" : "heart"} /> : (
        <Rows>{entries.map((value, i) => {
          const status = getOfferStatus(value, now);
          const title = "title" in value ? value.title : value.code;
          const saved = "products" in value ? totalOf(value) - value.price : 0;
          return <Row key={value.id} index={i} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center">
              {"products" in value ? (
                <span className="flex shrink-0 -space-x-4">{value.products.slice(0, 3).map((line) => <span key={line.product_id} className="relative h-14 w-14 overflow-hidden rounded-xl bg-surface-3 shadow-[0_0_0_3px_var(--surface)]"><Image src={safeImage(products[line.product_id]?.images)} alt="" fill sizes="56px" className="object-cover" /></span>)}</span>
              ) : (
                <button type="button" onClick={() => void copyCode(value.code)} aria-label={`Copy ${value.code}`} className={`ticket group flex h-14 w-fit shrink-0 items-center gap-2.5 px-7 font-mono text-base font-bold tracking-wide transition duration-300 ease-soft [--bite:8px] active:scale-95 ${status === "live" ? "bg-accent text-accent-fg" : "bg-surface-3 text-muted"}`}>{value.code}<Copy className="h-4 w-4 opacity-60 transition-opacity group-hover:opacity-100" /></button>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {"title" in value && <h3 className="font-serif text-base font-semibold text-fg">{value.title}</h3>}
                  {"code" in value && <h3 className="font-sans text-[15px] font-semibold text-fg">{couponText(value)}</h3>}
                  <StatusBadge status={status} label={value.enabled ? undefined : "Paused"} />
                </div>
                {"products" in value ? <>
                  <p className="tabular mt-1 text-sm text-fg"><span className="font-bold">{formatPrice(value.price)}</span>{saved > 0 && <span className="text-success"> saves {formatPrice(saved)}</span>}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{value.products.map((line) => (line.quantity > 1 ? `${line.quantity} × ` : "") + nameOf(line.product_id)).join(" + ")}</p>
                </> : <p className="tabular mt-1 text-[13px] text-muted">Used {value.redemptions ?? 0}{value.max_redemptions ? ` of ${value.max_redemptions}` : ""} {(value.max_redemptions ?? value.redemptions ?? 0) === 1 ? "time" : "times"}{value.per_customer_limit ? `, ${value.per_customer_limit} per customer` : ""}</p>}
                <p className="mt-0.5 text-[13px] text-muted">{dateTime(value.starts_at)} to {dateTime(value.ends_at)}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2"><Button size="sm" variant="outline" disabled={saving} onClick={() => void toggle(value)}>{value.enabled ? "Pause" : "Activate"}</Button><Button size="sm" variant="outline" disabled={saving} onClick={() => open(value)}>Edit</Button><button type="button" disabled={saving} onClick={() => void remove(value)} aria-label={`Delete ${title}`} className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger"><Trash2 className="h-4 w-4" /></button></div>
          </Row>;
        })}</Rows>
      )}
      {editor && <EditorDialog onClose={close}>
        <form onSubmit={save} className="h-full">
          <fieldset disabled={saving} className="flex h-full min-w-0 flex-col">
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
              <div>
                <h2 className="text-2xl font-semibold leading-tight">{combo ? "Combo deal" : "Coupon code"}</h2>
                <p className="mt-1 text-sm text-muted">{combo ? "At least two different products for one price." : "One code per order. Cancelled orders give the use back."}</p>
              </div>
              <button type="button" onClick={close} aria-label="Close promotion editor" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition duration-300 ease-soft hover:rotate-90 hover:text-fg"><X className="h-5 w-5" /></button>
            </header>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
              {combo ? <>
                <label className={labelClass}>Combo name<input required maxLength={120} value={combo.title} onChange={(event) => setCombo({ ...combo, title: event.target.value })} className={`${inputClass} mt-1.5 font-normal`} placeholder="Clip and scrunchie set" /></label>
                <div><div className="mb-2 flex items-center justify-between gap-3"><h3 className="font-sans text-[13px] font-semibold">Products ({combo.products.length} of 20)</h3><Button type="button" variant="outline" size="sm" disabled={combo.products.length >= 20} onClick={() => setPickerOpen(true)}><Plus className="h-4 w-4" />Add products</Button></div>
                  {!combo.products.length && <p className="rounded-xl bg-surface-2 p-5 text-center text-sm text-muted">Nothing here yet. Add two or more.</p>}
                  <ul className="divide-y divide-line">{combo.products.map((line) => <li key={line.product_id} className="enter flex items-center gap-3 py-3 [animation-duration:.4s]"><span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-3"><Image src={safeImage(products[line.product_id]?.images)} alt="" fill sizes="48px" className="object-cover" /></span><span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm font-semibold leading-snug">{nameOf(line.product_id)}</span><span className="tabular text-[13px] text-muted">{formatPrice(products[line.product_id]?.basePrice ?? products[line.product_id]?.price ?? 0)}</span></span><label className="block shrink-0"><span className="sr-only">Quantity for {nameOf(line.product_id)}</span><input type="number" min={1} max={20} required value={line.quantity} onChange={(event) => setCombo({ ...combo, products: combo.products.map((item) => item.product_id === line.product_id ? { ...item, quantity: Number(event.target.value) } : item) })} className={`${inputClass} tabular w-18!`} /></label><button type="button" onClick={() => setCombo({ ...combo, products: combo.products.filter((item) => item.product_id !== line.product_id) })} aria-label={`Remove ${nameOf(line.product_id)}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"><X className="h-4 w-4" /></button></li>)}</ul>
                </div>
                <label className={labelClass}>Combo price (৳)<input type="number" min="0.01" step="0.01" max="1000000" required value={combo.price || ""} onChange={(event) => setCombo({ ...combo, price: Number(event.target.value) })} className={`${inputClass} tabular mt-1.5 font-normal`} /><span className={combo.price > 0 && normalTotal > combo.price ? "tabular mt-1.5 block text-[13px] font-semibold text-success" : hintClass}>{combo.price > 0 && normalTotal > combo.price ? `Customers save ${formatPrice(normalTotal - combo.price)}. Apart these cost ${formatPrice(normalTotal)}.` : normalTotal ? `Apart these cost ${formatPrice(normalTotal)}. Go lower, or the combo never applies.` : "Add the products first to see what they cost apart."}</span></label>
              </> : coupon && <>
                <div inert className="ticket bg-accent px-8 py-6 text-center text-accent-fg"><p className="font-mono text-2xl font-bold tracking-wide">{coupon.code || "CODE"}</p><p className="mt-1 text-sm font-semibold">{couponText(coupon)}</p></div>
                <label className={labelClass}>Coupon code<input required readOnly={!newCoupon} pattern="[A-Za-z0-9_-]{3,40}" maxLength={40} value={coupon.code} onChange={(event) => setCoupon({ ...coupon, code: event.target.value.toUpperCase() })} className={`${inputClass} mt-1.5 font-mono ${newCoupon ? "" : "bg-surface-2!"}`} placeholder="WELCOME10" /><span className={hintClass}>{newCoupon ? "Letters, numbers, - and _. It cannot be renamed later." : "A code cannot be renamed."}</span></label>
                <div className="grid grid-cols-2 gap-4"><label className={labelClass}>Discount type<select value={coupon.type} onChange={(event) => setCoupon({ ...coupon, type: event.target.value as Coupon["type"] })} className={`${inputClass} mt-1.5 font-normal`}><option value="percentage">Percentage (%)</option><option value="fixed">Fixed amount (৳)</option></select></label><label className={labelClass}>Discount value<input type="number" min="0.01" step="0.01" max={coupon.type === "percentage" ? 100 : 1000000} required value={coupon.value || ""} onChange={(event) => setCoupon({ ...coupon, value: Number(event.target.value) })} className={`${inputClass} tabular mt-1.5 font-normal`} /></label></div>
                <div className="grid grid-cols-2 gap-4"><label className={labelClass}>Minimum spend (৳)<input type="number" min={0} max={1000000} step="0.01" required value={coupon.minimum_spend} onChange={(event) => setCoupon({ ...coupon, minimum_spend: Number(event.target.value) })} className={`${inputClass} tabular mt-1.5 font-normal`} /></label><label className={labelClass}>Discount cap (৳)<input type="number" min="0.01" max={1000000} step="0.01" value={coupon.maximum_discount ?? ""} onChange={(event) => setCoupon({ ...coupon, maximum_discount: event.target.value ? Number(event.target.value) : null })} className={`${inputClass} tabular mt-1.5 font-normal`} placeholder="No cap" /></label></div>
                <div className="grid grid-cols-2 gap-4"><label className={labelClass}>Total uses<input type="number" min={1} max={1000000} step={1} value={coupon.max_redemptions ?? ""} onChange={(event) => setCoupon({ ...coupon, max_redemptions: event.target.value ? Number(event.target.value) : null })} className={`${inputClass} tabular mt-1.5 font-normal`} placeholder="Unlimited" /></label><label className={labelClass}>Uses per customer<input type="number" min={1} max={1000} step={1} value={coupon.per_customer_limit ?? ""} onChange={(event) => setCoupon({ ...coupon, per_customer_limit: event.target.value ? Number(event.target.value) : null })} className={`${inputClass} tabular mt-1.5 font-normal`} placeholder="Unlimited" /></label></div>
                <p className="text-[13px] text-muted">Combo discounts come off first. Delivery is never discounted.</p>
              </>}
              <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Starts (Dhaka)<input type="datetime-local" required value={starts} onChange={(event) => setStarts(event.target.value)} className={`${inputClass} mt-1.5 font-normal`} /></label><label className={labelClass}>Ends (Dhaka)<input type="datetime-local" required value={ends} onChange={(event) => setEnds(event.target.value)} className={`${inputClass} mt-1.5 font-normal`} /></label></div>
              <CheckTile label="Active during these dates" checked={editor.enabled} onChange={(event) => { if (combo) setCombo({ ...combo, enabled: event.target.checked }); else if (coupon) setCoupon({ ...coupon, enabled: event.target.checked }); }} />
              {formError && <p role="alert" className="enter rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">{formError}</p>}
            </div>
            <footer className="flex shrink-0 justify-end gap-3 border-t border-line px-5 py-4 sm:px-7"><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button type="submit" loading={saving}>Save {combo ? "combo deal" : "coupon"}</Button></footer>
          </fieldset>
        </form>
        {pickerOpen && combo && <OfferProductPicker maxProducts={20} selectedIds={combo.products.map((line) => line.product_id)} onClose={() => setPickerOpen(false)} onAdd={(added) => {
          setProducts((current) => ({ ...current, ...Object.fromEntries(added.map((product) => [product.id, product])) }));
          setCombo((current) => current ? { ...current, products: [...current.products, ...added.filter((product) => !current.products.some((line) => line.product_id === product.id)).map((product) => ({ product_id: product.id, quantity: 1 }))].slice(0, 20) } : null);
        }} />}
      </EditorDialog>}
    </Panel>
  );
}
