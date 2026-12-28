"use client";

import { useEffect, useState } from "react";
import Image from "@/src/components/ui/Image";
import Link from "next/link";
import useSWR from "swr";
import { API_BASE, OFFER_POLL_MS } from "@/src/lib/constants";
import { fetchProducts } from "@/src/lib/api";
import { getOfferStatus, type ComboDeal } from "@/src/lib/offers";
import { cn, formatPrice, safeImage } from "@/src/lib/utils";
import { openCart } from "@/src/hooks/useAddToCart";
import { useCartStore } from "@/src/store/useCartStore";
import { useToast } from "@/src/providers/ToastProvider";
import { Badge } from "@/src/components/ui/Badge";
import { Button } from "@/src/components/ui/Button";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Select } from "@/src/components/ui/Field";
import { Section, SectionHeader } from "@/src/components/ui/Section";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { Reveal } from "@/src/components/motion/Reveal";
import type { Product } from "@/src/types/product";

export async function fetchCombos(): Promise<ComboDeal[]> {
  const response = await fetch(`${API_BASE}/offers/combos`);
  if (!response.ok) throw new Error("Could not load combo deals");
  return (await response.json()).data ?? [];
}

function ComboCard({ combo, products }: { combo: ComboDeal; products: Map<string, Product> }) {
  const { addToast } = useToast();
  const addItem = useCartStore((state) => state.addItem);
  const [choices, setChoices] = useState<Record<string, { size?: string; color?: string }>>({});
  const complete = combo.products.every((line) => {
    const product = products.get(line.product_id);
    const choice = choices[line.product_id];
    return product && product.stock !== "out-of-stock" &&
      (!product.variants?.sizes?.length || choice?.size) &&
      (!product.variants?.colors?.length || choice?.color);
  });
  const normal = combo.products.reduce((sum, line) => sum + (products.get(line.product_id)?.price ?? 0) * line.quantity, 0);
  const lowerPrice = normal > 0 ? Math.min(combo.price, normal) : combo.price;
  const addCombo = () => {
    if (!complete) return;
    const cart = useCartStore.getState().items;
    for (const line of combo.products) {
      const product = products.get(line.product_id)!;
      const existing = cart.filter((item) => item.product.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
      if (product.stockQuantity !== undefined && existing + line.quantity > product.stockQuantity) {
        addToast(`Not enough stock for ${product.name}`, "error"); return;
      }
    }
    for (const line of combo.products) {
      addItem({ product: products.get(line.product_id)!, quantity: line.quantity, selectedSize: choices[line.product_id]?.size, selectedColor: choices[line.product_id]?.color });
    }
    addToast(`${combo.title} added. The discount is applied in the cart.`, "success", { action: { label: "View cart", onClick: openCart } });
  };
  return (
    <article className="flex flex-col rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-6">
      <div className="flex">
        {combo.products.slice(0, 4).map((line, i) => {
          const product = products.get(line.product_id);
          return (
            <Link key={line.product_id} href={product ? `/product/${product.slug}` : "/offers"} tabIndex={-1} aria-hidden="true" className={cn("relative aspect-[4/5] w-[38%] max-w-32 overflow-hidden rounded-xl border-4 border-surface bg-surface-2 transition-transform duration-300 ease-soft hover:z-10 hover:-translate-y-1.5 hover:rotate-0", i > 0 && "-ml-7", i % 2 ? "rotate-3" : "-rotate-2")}>
              <Image src={safeImage(product?.images)} alt="" fill sizes="130px" className="object-cover" />
            </Link>
          );
        })}
      </div>
      <h3 className="mt-5 text-2xl font-semibold text-fg">{combo.title}</h3>
      <ul className="mb-5 mt-3 flex-1 space-y-3.5">
        {combo.products.map((line) => {
          const product = products.get(line.product_id);
          return (
            <li key={line.product_id} className="text-[15px]">
              {product ? <Link href={`/product/${product.slug}`} className="font-medium text-fg transition-colors hover:text-link"><span className="tabular">{line.quantity}</span> × {product.name}</Link> : <span className="text-danger">This product is no longer available</span>}
              {product?.stock === "out-of-stock" && <span className="block text-[13px] text-danger">Out of stock</span>}
              {product && (!!product.variants?.sizes?.length || !!product.variants?.colors?.length) && (
                <div className="mt-2 flex gap-2">
                  {!!product.variants.sizes?.length && (
                    <Select aria-label={`Size for ${product.name}`} value={choices[product.id]?.size ?? ""} onChange={(event) => setChoices((current) => ({ ...current, [product.id]: { ...current[product.id], size: event.target.value } }))}>
                      <option value="">Choose a size</option>
                      {product.variants.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                    </Select>
                  )}
                  {!!product.variants.colors?.length && (
                    <Select aria-label={`Colour for ${product.name}`} value={choices[product.id]?.color ?? ""} onChange={(event) => setChoices((current) => ({ ...current, [product.id]: { ...current[product.id], color: event.target.value } }))}>
                      <option value="">Choose a colour</option>
                      {product.variants.colors.map((color) => <option key={color.name} value={color.name}>{color.name}</option>)}
                    </Select>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <strong className="tabular text-2xl font-bold text-price">{formatPrice(lowerPrice)}</strong>
        {normal > lowerPrice && <><span className="tabular text-[15px] text-muted line-through">{formatPrice(normal)}</span><Badge variant="sale">Save {formatPrice(normal - lowerPrice)}</Badge></>}
      </div>
      <Button size="lg" onClick={addCombo} disabled={!complete} className="sheen">{complete ? "Add combo to cart" : "Choose the options above"}</Button>
      <p className="mt-3 text-[13px] text-muted">{normal <= combo.price && normal > 0 ? "Bought separately these cost less today, so you pay the lower total." : "The discount is applied automatically in the cart."}</p>
    </article>
  );
}

export function ComboDeals({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  const deals = useSWR('/offers/combos', fetchCombos, { refreshInterval: OFFER_POLL_MS });
  const ids = [...new Set((deals.data ?? []).flatMap((combo) => combo.products.map((line) => line.product_id)))];
  const catalog = useSWR(ids.length ? ['combo-catalog', ids.join(',')] : null, async () => {
    const pages = await Promise.all(Array.from({ length: Math.ceil(ids.length / 100) }, (_, index) => fetchProducts({ ids: ids.slice(index * 100, index * 100 + 100), limit: 100 })));
    return new Map(pages.flatMap((page) => page.products).map((product) => [product.id, product]));
  }, { refreshInterval: OFFER_POLL_MS });
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1_000); return () => window.clearInterval(timer); }, []);
  const active = (deals.data ?? []).filter((combo) => getOfferStatus(combo, now) === 'live');
  if (compact && (!active.length || deals.error || catalog.error)) return null;
  // Nothing to show (yet): leave the space to the sale itself instead of an empty box.
  if (!deals.error && !active.length) return null;
  const list = (
    deals.error || catalog.error ? (
      <EmptyState title="Combo deals could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={() => { void deals.mutate(); void catalog.mutate(); }} />
    ) : (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ids.length > 0 && catalog.isLoading
          ? Array.from({ length: Math.min(active.length, 3) }, (_, i) => <Skeleton key={i} className="h-96 rounded-2xl" />)
          : (compact ? active.slice(0, 3) : active).map((combo, i) => <Reveal key={combo.id} delay={i * 80}><ComboCard combo={combo} products={catalog.data ?? new Map()} /></Reveal>)}
      </div>
    )
  );
  return compact ? (
    <Section>
      <SectionHeader title="Better together" description="Buy these as a set and pay less than one by one." href="/offers" linkLabel="All offers" />
      {list}
    </Section>
  ) : (
    <section aria-labelledby="combos" className="mb-12">
      <h2 id="combos" className="mb-6 text-2xl font-semibold text-fg sm:text-3xl">Combo deals</h2>
      {list}
    </section>
  );
}
