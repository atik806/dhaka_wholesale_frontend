"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Countdown } from "@/src/components/home/PromoBanner";
import { Words } from "@/src/components/motion/Reveal";
import { ComboDeals, fetchCombos } from "@/src/components/product/ComboDeals";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Pagination } from "@/src/components/ui/Pagination";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { fetchFlashSale, fetchProducts } from "@/src/lib/api";
import { OFFER_POLL_MS } from "@/src/lib/constants";
import { getCountdownParts, getOfferStatus } from "@/src/lib/offers";

export default function SaleProductsPage() {
  const [now, setNow] = useState(() => Date.now());
  const [page, setPage] = useState(1);
  const sale = useSWR('/offers', () => fetchFlashSale(), { refreshInterval: OFFER_POLL_MS });
  // ComboDeals reads the same key. Waiting for both keeps the page from jumping
  // when the combos turn up above the products.
  const combos = useSWR('/offers/combos', fetchCombos, { refreshInterval: OFFER_POLL_MS });
  const status = getOfferStatus(sale.data ?? {}, now);
  const live = status === 'live';
  const products = useSWR(live ? `sale-products:${page}` : sale.data !== undefined ? 'popular-products' : null,
    () => live ? fetchProducts({ onSale: true, page, limit: 12, sort: 'price-asc' }) : fetchProducts({ limit: 8, sort: 'popular' }),
    { refreshInterval: OFFER_POLL_MS });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const retry = () => { void sale.mutate(); void products.mutate(); };

  return (
    <div className="container min-h-[70vh] py-5 sm:py-8">
      <Breadcrumbs items={[{ label: "Offers" }]} />

      {sale.error ? (
        <EmptyState page title="The offers could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={retry} />
      ) : sale.isLoading || combos.isLoading ? (
        <div role="status" aria-label="Loading offers">
          <h1 className="sr-only">Offers</h1>
          <Skeleton className="mb-10 h-36 rounded-2xl" />
          <ProductGrid products={[]} loading />
        </div>
      ) : (
        <>
          {live ? (
            <header className="ticket mb-10 grid items-center gap-8 bg-accent px-9 py-10 text-accent-fg sm:px-14 sm:py-14 lg:grid-cols-[minmax(0,1fr)_auto]">
              <h1 className="max-w-[20ch] text-4xl font-semibold leading-[1.1] text-accent-fg sm:text-6xl"><Words now>{sale.data?.title || 'On sale now'}</Words></h1>
              <Countdown {...getCountdownParts(sale.data?.ends_at, now)} />
            </header>
          ) : (
            <header className="mb-10">
              <h1 className="max-w-[20ch] text-4xl font-semibold leading-[1.08] text-fg sm:text-6xl">
                <Words now>{status === 'scheduled' ? 'A new sale starts soon' : 'No sale right now'}</Words>
              </h1>
              <p className="enter mt-3 max-w-[52ch] text-base text-muted sm:text-lg" style={{ "--d": "200ms" } as React.CSSProperties}>
                {status === 'scheduled' ? 'Please check back soon. Until then, these are our most popular products.' : 'Our everyday prices are wholesale prices. These are our most popular products.'}
              </p>
            </header>
          )}

          <ComboDeals />

          {products.error ? (
            <EmptyState title="The products could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={retry} />
          ) : (
            <>
              <h2 className="sr-only">Products</h2>
              <ProductGrid products={products.data?.products ?? []} loading={products.isLoading} emptyTitle="Nothing is on sale yet" />
              {live && <Pagination page={page} totalPages={products.data?.totalPages ?? 0} onChange={(next) => { setPage(next); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
            </>
          )}
        </>
      )}
    </div>
  );
}
