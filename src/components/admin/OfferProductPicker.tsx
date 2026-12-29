"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "@/src/components/ui/Image";
import useSWR from "swr";
import { Check, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { LoadingRows, Nothing, sideDialog } from "./operations/shared";
import { Button } from "@/src/components/ui/Button";
import { fetchProducts } from "@/src/lib/api";
import { formatPrice, safeImage } from "@/src/lib/utils";
import type { Product } from "@/src/types/product";

interface OfferProductPickerProps {
  selectedIds: string[];
  onAdd: (products: Product[]) => void;
  onClose: () => void;
  maxProducts?: number;
}

const PAGE_SIZE = 20;

export function OfferProductPicker({ selectedIds, onAdd, onClose, maxProducts = 200 }: OfferProductPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<Record<string, Product>>({});
  const { data, error, isLoading, mutate } = useSWR(
    ["offer-product-picker", page, debouncedSearch],
    ([, currentPage, term]: [string, number, string]) => fetchProducts({
      page: currentPage,
      limit: PAGE_SIZE,
      sort: "newest",
      search: term || undefined,
      includeHidden: true,
    }),
    { keepPreviousData: true, revalidateOnFocus: false },
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const pendingCount = Object.keys(pending).length;
  const limitReached = selectedIds.length + pendingCount >= maxProducts;
  const loading = isLoading || search.trim() !== debouncedSearch;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const toggleProduct = (product: Product) => {
    if (selectedIds.includes(product.id)) return;
    setPending((current) => {
      if (current[product.id]) {
        const next = { ...current };
        delete next[product.id];
        return next;
      }
      if (selectedIds.length + Object.keys(current).length >= maxProducts) return current;
      return { ...current, [product.id]: product };
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className={sideDialog}
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
          <div>
            <h2 id={titleId} className="text-2xl font-semibold leading-tight">Add products</h2>
            <p className="mt-1 text-sm text-muted">Tick as many as you like, also across pages.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close product picker" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition duration-300 ease-soft hover:rotate-90 hover:text-fg">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="shrink-0 space-y-3 px-5 pt-5 sm:px-7">
          <label className="relative block">
            <span className="sr-only">Search all products</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              autoFocus
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search products by name"
              className="h-11 w-full rounded-full border border-line-strong bg-surface pl-11 pr-4 text-sm outline-none transition-colors placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/25"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted" aria-live="polite">
            <span>{data ? `${data.total} ${debouncedSearch ? "matching" : "total"} products` : "All products"}</span>
            <span>{selectedIds.length} already in, {pendingCount} selected</span>
          </div>
        </div>

        <div className="min-h-48 flex-1 overflow-y-auto px-5 py-4 sm:px-7" aria-busy={loading}>
          {loading ? (
            <LoadingRows rows={6} className="h-18" />
          ) : error ? (
            <div role="alert" className="space-y-3 py-10 text-center"><p className="text-sm text-danger">The products could not be loaded.</p><Button variant="outline" onClick={() => void mutate()}>Try again</Button></div>
          ) : !data?.products.length ? (
            <Nothing drawing="search" title={debouncedSearch ? "No match" : "The shop has no products yet"} description={debouncedSearch ? "Try a shorter word." : undefined} />
          ) : (
            <div className="grid gap-2">
              {data.products.map((product, i) => {
                const alreadyAdded = selectedIds.includes(product.id);
                const checked = alreadyAdded || Boolean(pending[product.id]);
                const disabled = alreadyAdded || (limitReached && !checked);
                return (
                  <label key={product.id} style={{ "--d": `${Math.min(i, 10) * 25}ms` } as React.CSSProperties} className={`enter flex items-center gap-3.5 rounded-xl p-2.5 pr-4 transition-colors duration-200 [animation-duration:.4s] has-focus-visible:outline-2 has-focus-visible:outline-accent ${checked ? "bg-accent-soft" : "hover:bg-surface-2"} ${disabled ? "cursor-default" : "cursor-pointer"} ${disabled && !checked ? "opacity-50" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleProduct(product)}
                      aria-label={`Select ${product.name}`}
                      className="ml-1 h-5 w-5 shrink-0 accent-accent"
                    />
                    <Image src={safeImage(product.images)} alt="" width={56} height={56} unoptimized className="h-14 w-14 shrink-0 rounded-xl bg-surface-3 object-cover" onError={(event) => { event.currentTarget.src = "/placeholder.svg"; }} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted">{product.category}</span>
                      {alreadyAdded && <span className="mt-0.5 flex items-center gap-1 text-[13px] font-medium text-success"><Check className="h-3.5 w-3.5" />Already in</span>}
                      {product.stock === "out-of-stock" && <span className="mt-0.5 block text-[13px] text-danger">Out of stock</span>}
                    </span>
                    <span className="tabular shrink-0 text-sm font-bold">{formatPrice(product.basePrice ?? product.price)}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <footer className="shrink-0 space-y-4 border-t border-line px-5 py-4 sm:px-7">
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => setPage((value) => value - 1)} disabled={page <= 1 || loading}><ChevronLeft className="h-4 w-4" />Previous</Button>
              <span className="tabular text-[13px] text-muted">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage((value) => value + 1)} disabled={page >= totalPages || loading}>Next<ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
          {limitReached && <p role="status" className="text-[13px] font-medium text-accent-text">That is the most one offer can hold: {maxProducts} products.</p>}
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={() => { onAdd(Object.values(pending)); onClose(); }} disabled={!pendingCount}>Add selected products ({pendingCount})</Button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
