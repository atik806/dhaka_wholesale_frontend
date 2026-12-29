"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { Button } from "@/src/components/ui/Button";
import Image from "@/src/components/ui/Image";
import { Countdown } from "@/src/components/home/PromoBanner";
import { Field, LoadingRows, Nothing, PageTitle, Panel, Row, Rows, SearchBox, Tabs, inputClass } from "@/src/components/admin/operations/shared";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { OfferProductPicker } from "@/src/components/admin/OfferProductPicker";
import { PromotionsManager } from "@/src/components/admin/PromotionsManager";
import { adminFetcher } from "@/src/lib/admin-api";
import { fetchProducts } from "@/src/lib/api";
import {
  dhakaInputToIso,
  getCountdownParts,
  getDiscountPercent,
  getOfferStatus,
  toDhakaInputValue,
  type FlashSale,
  type PromotionConfig,
} from "@/src/lib/offers";
import { formatPrice, safeImage } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import type { Product } from "@/src/types/product";

type Tab = "flash" | "combos" | "coupons";

interface SelectedProduct {
  product: Product;
  salePrice: string;
}

function defaultSaleWindow() {
  const start = new Date();
  start.setSeconds(0, 0);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    starts: toDhakaInputValue(start.toISOString()),
    ends: toDhakaInputValue(end.toISOString()),
  };
}

export default function OffersPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const defaults = useMemo(() => defaultSaleWindow(), []);
  const [tab, setTab] = useState<Tab>("flash");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Record<string, SelectedProduct>>({});
  const [savedSale, setSavedSale] = useState<FlashSale | null>(null);
  const [saleName, setSaleName] = useState("Flash sale");
  const [starts, setStarts] = useState(defaults.starts);
  const [ends, setEnds] = useState(defaults.ends);
  const [search, setSearch] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [promotionConfig, setPromotionConfig] = useState<PromotionConfig>({ combos: [], coupons: [] });
  const [cutPercent, setCutPercent] = useState("10");

  const loadPromotions = useCallback(async () => {
    const response = await adminFetcher<PromotionConfig>("/offers/manage");
    setPromotionConfig(response.data);
  }, []);

  const loadOffer = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await adminFetcher<FlashSale | null>(`/offers?fresh=${Date.now()}`);
      await loadPromotions();
      const sale = response.data;
      const ids = sale?.products.map((item) => item.product_id) ?? [];
      const pages = await Promise.all(
        Array.from({ length: Math.ceil(ids.length / 100) }, (_, index) =>
          fetchProducts({ ids: ids.slice(index * 100, index * 100 + 100), limit: 100 }),
        ),
      );
      const products = pages.flatMap((page) => page.products);
      const nextSelected: Record<string, SelectedProduct> = {};
      for (const product of products) {
        const item = sale?.products.find((item) => item.product_id === product.id);
        if (item) nextSelected[product.id] = { product, salePrice: String(item.price) };
      }
      setSelected(nextSelected);
      setSavedSale(sale);
      setSaleName(sale?.title || "Flash sale");
      setStarts(toDhakaInputValue(sale?.starts_at) || defaults.starts);
      setEnds(toDhakaInputValue(sale?.ends_at) || defaults.ends);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [defaults.ends, defaults.starts, loadPromotions]);

  useEffect(() => {
    (async () => {
      await loadOffer();
    })();
  }, [loadOffer]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (!search.trim()) { setCatalog([]); setSearchError(""); setSearching(false); return; }
      setSearching(true);
      setSearchError("");
      try {
        const result = await fetchProducts({ search: search.trim(), limit: 20, includeHidden: true }, controller.signal);
        if (!controller.signal.aborted) setCatalog(result.products);
      } catch {
        if (!controller.signal.aborted) { setCatalog([]); setSearchError("Product search failed. Try again."); }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search]);

  const selectedList = useMemo(() => Object.values(selected), [selected]);
  const startsAt = dhakaInputToIso(starts);
  const endsAt = dhakaInputToIso(ends);
  const status = getOfferStatus(savedSale ?? {}, now);
  const searchResults = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return [];
    return catalog
      .filter((product) => !selected[product.id])
      .filter((product) => product.name.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [catalog, search, selected]);

  const addProducts = (products: Product[]) => {
    setSelected((current) => {
      const next = { ...current };
      for (const product of products) {
        if (next[product.id] || Object.keys(next).length >= 200) continue;
        const normalPrice = product.basePrice ?? product.price;
        const suggestedPrice = Math.max(0.01, Math.round(normalPrice * 90) / 100);
        next[product.id] = { product, salePrice: String(product.price < normalPrice ? product.price : suggestedPrice) };
      }
      return next;
    });
    setSearch("");
  };

  const removeProduct = (productId: string) => {
    setSelected((current) => {
      const next = { ...current };
      delete next[productId];
      return next;
    });
  };

  const saveSale = async () => {
    const title = saleName.trim();
    if (!title) {
      addToast("Enter a sale name", "error");
      return;
    }
    if (!startsAt || !endsAt || Date.parse(endsAt) <= Date.parse(startsAt)) {
      addToast("The end time must be after the start time", "error");
      return;
    }
    if (Date.parse(endsAt) <= now) {
      addToast("Choose an end time in the future", "error");
      return;
    }
    if (selectedList.length === 0) {
      addToast("Add at least one product to the sale", "error");
      return;
    }

    const invalid = selectedList.find(({ product, salePrice }) => {
      const normalPrice = product.basePrice ?? product.price;
      const price = Number(salePrice);
      return !Number.isFinite(price) || price <= 0 || price >= normalPrice;
    });
    if (invalid) {
      addToast(`Lower the sale price of ${invalid.product.name}`, "error");
      return;
    }

    setSaving(true);
    try {
      const sale: FlashSale = {
        title,
        enabled: true,
        starts_at: startsAt,
        ends_at: endsAt,
        products: selectedList.map(({ product, salePrice }) => ({ product_id: product.id, price: Number(salePrice) })),
      };
      const response = await adminFetcher<FlashSale>("/offers", {
        method: "PUT",
        body: JSON.stringify(sale),
      });
      setSavedSale(response.data);
      addToast(getOfferStatus(response.data, now) === "scheduled" ? "Flash sale scheduled" : "Flash sale is live", "success");
    } catch (error) {
      addToast(error instanceof Error ? error.message : "The sale was not saved", "error");
    } finally {
      setSaving(false);
    }
  };

  const endSale = async () => {
    const ok = await confirm(
      "End this flash sale now?",
      "Every product goes back to its normal price. A homepage banner that links to the Offers page disappears too.",
      { confirmLabel: "End sale", danger: true },
    );
    if (!ok) return;

    setSaving(true);
    try {
      await adminFetcher("/offers/end", { method: "POST" });
      setSavedSale((current) => current ? { ...current, enabled: false } : null);
      addToast("The sale is over. Normal prices are back.", "success");
    } catch (error) {
      addToast(error instanceof Error ? error.message : "The sale is still running", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingRows rows={5} className="h-24" />;

  if (loadError) return (
    <Nothing title="The offers could not be loaded" drawing="search">
      <p role="alert" className="mb-5 text-sm font-medium text-danger">{loadError}</p>
      <Button onClick={loadOffer}>Try again</Button>
    </Nothing>
  );

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "flash", label: "Flash sale", count: selectedList.length },
    { id: "combos", label: "Combo deals", count: promotionConfig.combos.length },
    { id: "coupons", label: "Coupons", count: promotionConfig.coupons.length },
  ];

  const statusLabel = status === "live" ? "Live now" : status === "draft" ? (savedSale ? "Switched off" : "Not saved yet") : undefined;
  const upcoming = endsAt && Date.parse(endsAt) > now;
  const cutAll = () => {
    const percent = Number(cutPercent);
    if (!(percent > 0 && percent < 100)) {
      addToast("Enter a percentage between 1 and 99", "error");
      return;
    }
    setSelected((current) => Object.fromEntries(Object.entries(current).map(([id, item]) => {
      const normalPrice = item.product.basePrice ?? item.product.price;
      return [id, { ...item, salePrice: String(Math.max(1, Math.round(normalPrice * (1 - percent / 100)))) }];
    })));
  };

  return (
    <fieldset disabled={saving} className="min-w-0">
      {dialog}
      {pickerOpen && <OfferProductPicker selectedIds={Object.keys(selected)} onAdd={addProducts} onClose={() => setPickerOpen(false)} />}
      <PageTitle title="Offers" description="Sales, combo prices and coupon codes. All times are Dhaka time.">
        {tab === "flash" && <Button onClick={saveSale} loading={saving} className="sheen">Save sale</Button>}
      </PageTitle>
      <Tabs label="Offer types" tabs={tabs} value={tab} onChange={setTab} />

      {tab !== "flash" ? (
        <PromotionsManager key={tab} kind={tab} config={promotionConfig} onUpdate={loadPromotions} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-6">
            <Panel title="When it runs" description="Prices go back to normal by themselves at the end." action={<StatusBadge status={status} label={statusLabel} />}>
              <Field label="Sale name" hint="The big title on the Offers page.">
                <input value={saleName} onChange={(event) => setSaleName(event.target.value)} className={inputClass} maxLength={120} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Starts">
                  <input type="datetime-local" value={starts} onChange={(event) => setStarts(event.target.value)} className={inputClass} />
                </Field>
                <Field label="Ends" error={endsAt && !upcoming ? "This time has already passed." : undefined}>
                  <input type="datetime-local" value={ends} onChange={(event) => setEnds(event.target.value)} className={inputClass} />
                </Field>
              </div>
              {savedSale?.enabled && status !== "ended" && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                  <p className="text-sm text-muted">Need to stop early? Every price goes back at once.</p>
                  <Button variant="danger" size="sm" onClick={endSale} disabled={saving}>End sale now</Button>
                </div>
              )}
            </Panel>

            <Panel title="Products on sale" description="Every sale price has to be lower than the normal price.">
              <div className="flex flex-wrap gap-3">
                <div className="relative min-w-0 flex-1 basis-60">
                  <SearchBox value={search} onChange={setSearch} label="Search products to add" />
                  {search.trim() && (
                    <div className="enter absolute z-20 mt-2 max-h-80 w-full overflow-auto rounded-2xl bg-surface p-1.5 shadow-[0_0_0_1px_var(--line),0_22px_40px_-14px_hsl(var(--shadow-color)/0.3)] [animation-duration:.25s]">
                      {searchResults.length ? searchResults.map((product) => (
                        <button key={product.id} type="button" onClick={() => addProducts([product])} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-surface-2">
                          <Photo product={product} />
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{product.name}</span>
                          <span className="tabular shrink-0 pr-2 text-sm font-semibold">{formatPrice(product.basePrice ?? product.price)}</span>
                        </button>
                      )) : <p className="px-3 py-4 text-center text-sm text-muted">{searching ? "Searching" : searchError || "No match"}</p>}
                    </div>
                  )}
                </div>
                <Button variant="outline" onClick={() => setPickerOpen(true)} disabled={selectedList.length >= 200}><Plus className="h-4 w-4" />Add products</Button>
              </div>

              {selectedList.length === 0 ? (
                <Nothing title="Nothing on sale yet" description="Pick products from the shop, then give each one a sale price." drawing="bag" />
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
                    <label htmlFor="cut-all">Take</label>
                    <span className="relative w-24">
                      <input id="cut-all" type="number" inputMode="numeric" min={1} max={99} value={cutPercent} onChange={(event) => setCutPercent(event.target.value)} className={inputClass + " tabular pr-8"} />
                      <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2">%</span>
                    </span>
                    <span>off all {selectedList.length} products</span>
                    <Button variant="outline" size="sm" onClick={cutAll}>Set prices</Button>
                  </div>
                  <Rows>
                    {selectedList.map(({ product, salePrice }, i) => {
                      const normalPrice = product.basePrice ?? product.price;
                      const discount = getDiscountPercent(normalPrice, Number(salePrice));
                      const validPrice = Number(salePrice) > 0 && Number(salePrice) < normalPrice;
                      return (
                        <Row key={product.id} index={i} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 sm:grid-cols-[auto_minmax(0,1fr)_8rem_5rem_auto]">
                          <Photo product={product} />
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-sm font-semibold leading-snug text-fg">{product.name}</p>
                            <p className="tabular mt-0.5 text-[13px] text-muted">Normally {formatPrice(normalPrice)}</p>
                          </div>
                          <div className="relative max-sm:col-start-2 max-sm:row-start-2">
                            <span aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">৳</span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              max={Math.max(0.01, normalPrice - 0.01)}
                              step="0.01"
                              value={salePrice}
                              onChange={(event) => setSelected((current) => ({
                                ...current,
                                [product.id]: { ...current[product.id], salePrice: event.target.value },
                              }))}
                              aria-invalid={validPrice ? undefined : true}
                              className={inputClass + " tabular pl-8 font-semibold"}
                              aria-label={`Sale price for ${product.name}`}
                            />
                          </div>
                          <span className={`tabular text-sm font-bold max-sm:row-start-2 ${validPrice ? "text-success" : "text-danger"}`}>{validPrice ? discount ? `${discount}% off` : "<1% off" : "Too high"}</span>
                          <button type="button" onClick={() => removeProduct(product.id)} aria-label={`Remove ${product.name}`} className="flex h-10 w-10 items-center justify-center justify-self-end rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger max-sm:col-start-3 max-sm:row-start-1">
                            <X className="h-4 w-4" />
                          </button>
                        </Row>
                      );
                    })}
                  </Rows>
                </>
              )}
            </Panel>
          </div>

          <aside className="min-w-0 xl:sticky xl:top-22">
            <Panel title="What shoppers see" description="At the top of the Offers page while the sale runs.">
              <div inert className="ticket bg-accent px-8 py-7 text-accent-fg">
                <p className="mb-5 font-serif text-2xl font-semibold leading-tight">{saleName.trim() || "Flash sale"}</p>
                <div className="[zoom:.72]"><Countdown {...getCountdownParts(upcoming ? endsAt : null, now)} /></div>
              </div>
              <p className="text-sm text-muted">The banner on the homepage has its own text, in <Link href="/admin/site-settings" className="font-semibold text-link hover:underline">Site Settings</Link>.</p>
            </Panel>
          </aside>
        </div>
      )}
    </fieldset>
  );
}

const Photo = ({ product }: { product: Product }) => (
  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-3"><Image src={safeImage(product.images)} alt="" fill sizes="48px" className="object-cover" /></span>
);
