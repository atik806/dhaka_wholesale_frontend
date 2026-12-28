"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Star, Trash2 } from "lucide-react";
import { fetchProducts, fetchCategories } from "@/src/lib/api";
import type { Product, Category } from "@/src/types/product";
import { buttonClasses } from "@/src/components/ui/Button";
import Image from "@/src/components/ui/Image";
import { DataTable, RowButton, type Column } from "@/src/components/admin/DataTable";
import { PageTitle, pillSelect } from "@/src/components/admin/operations/shared";
import { Stats } from "@/src/components/admin/StatsCard";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { cn, formatPrice, safeImage } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import { adminFetcher, fetchAdminProductStockStats, type ProductStockStats } from "@/src/lib/admin-api";
import { useRealtimeInvalidate } from "@/src/hooks/useRealtimeInvalidate";

const PER_PAGE = 10;

export default function AdminProductsPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [stockStats, setStockStats] = useState<ProductStockStats | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    fetchCategories(undefined, true)
      .then((cats) => { if (active) setCategories(cats); })
      .catch(() => {});
    fetchAdminProductStockStats()
      .then((stats) => { if (active) setStockStats(stats); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const categorySlug = useMemo(() => {
    if (!categoryFilter) return undefined;
    return categories.find((c) => c.name === categoryFilter)?.slug;
  }, [categories, categoryFilter]);

  const categorySlugReady = !categoryFilter || Boolean(categorySlug);

  const productsKey = categorySlugReady
    ? `admin-products:${page}:${debouncedSearch}:${categorySlug ?? ""}`
    : null;

  const { data: productsData, error, isLoading: loading, mutate } = useSWR(
    productsKey,
    () =>
      fetchProducts({
        page,
        limit: PER_PAGE,
        search: debouncedSearch || undefined,
        category: categorySlug,
        sort: "newest",
        includeHidden: true,
      }),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    },
  );

  const refreshAll = useCallback(async () => {
    await mutate();
    const stats = await fetchAdminProductStockStats().catch(() => null);
    if (stats) setStockStats(stats);
  }, [mutate]);

  useRealtimeInvalidate({ table: "products", onInvalidate: refreshAll });
  useRealtimeInvalidate({ table: "categories", onInvalidate: refreshAll });

  const products = productsData?.products ?? [];
  const totalPages = Math.max(productsData?.totalPages ?? 1, 1);

  const handleFilterChange = (value: string) => {
    setCategoryFilter(value);
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleDelete = useCallback(async (product: Product) => {
    const ok = await confirm(
      `Delete "${product.name}"?`,
      "This removes the product from the catalog and saved carts. Order and stock history are preserved.",
      { confirmLabel: "Delete", danger: true },
    );
    if (!ok) return;
    try {
      const result = await adminFetcher<{ message: string }>(`/products/${product.id}`, { method: "DELETE" });
      addToast(result.data.message, "success");
      await refreshAll();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to delete product", "error");
    }
  }, [confirm, addToast, refreshAll]);

  const photo = (p: Product, size: string) => (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-lg bg-surface-2", size)}>
      <Image src={safeImage(p.images)} alt="" fill sizes="64px" className="object-cover" />
    </span>
  );
  const price = (p: Product) => (
    <span className="tabular font-bold text-price">
      {formatPrice(p.price)}
      {p.originalPrice ? <span className="ml-1.5 text-[13px] font-normal text-muted line-through">{formatPrice(p.originalPrice)}</span> : null}
    </span>
  );
  const actions = (p: Product) => (
    <span className="inline-flex items-center">
      <Link href={`/product/${p.slug}`} target="_blank" aria-label={`See ${p.name} in the shop`} title="See it in the shop" onClick={(e) => e.stopPropagation()} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-fg"><ExternalLink className="h-4 w-4" /></Link>
      <RowButton danger aria-label={`Delete ${p.name}`} onClick={() => void handleDelete(p)}><Trash2 className="h-4 w-4" /></RowButton>
    </span>
  );

  const columns: Column<Product>[] = [
    {
      key: "name",
      label: "Product",
      render: (p) => (
        <div className="flex items-center gap-4">
          {photo(p, "h-16 w-14")}
          <div className="min-w-0">
            <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg">{p.name}</p>
            <p className="mt-0.5 text-[13px] text-muted">{p.category}{p.variants?.colors?.length ? `, ${p.variants.colors.length} colours` : ""}</p>
          </div>
        </div>
      ),
    },
    { key: "stock", label: "Stock", render: (p) => <StatusBadge status={p.stock} /> },
    { key: "rating", label: "Rating", render: (p) => p.reviewCount > 0 ? <span className="tabular inline-flex items-center gap-1.5"><Star className="h-4 w-4 fill-accent text-accent" aria-hidden="true" />{p.rating.toFixed(1)}</span> : <span className="text-muted">No reviews</span> },
    { key: "price", label: "Price", end: true, render: price },
    { key: "actions", label: "", end: true, render: actions },
  ];

  return (
    <div>
      {dialog}
      <PageTitle title="Products" description="What shoppers see. Click a product to change it.">
        <Link href="/admin/products/new" className={buttonClasses({ className: "sheen" })}><Plus className="h-4 w-4" />Add product</Link>
      </PageTitle>

      <Stats
        className="mb-6"
        items={[
          { label: "In the shop", value: stockStats?.total ?? null },
          { label: "Running low", value: stockStats?.lowStock ?? null, tone: "waiting", href: "/admin/inventory" },
          { label: "Out of stock", value: stockStats?.outOfStock ?? null, tone: "bad", href: "/admin/inventory" },
        ]}
      />

      <DataTable
        columns={columns}
        data={products}
        keyExtractor={(p) => p.id}
        onRowClick={(p) => router.push(`/admin/products/${p.slug}`)}
        searchable
        searchValue={search}
        searchPlaceholder="Search products"
        onSearchChange={handleSearchChange}
        tools={categories.length > 0 && (
          <select aria-label="Category" value={categoryFilter} onChange={(e) => handleFilterChange(e.target.value)} className={pillSelect}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
          </select>
        )}
        loading={loading}
        error={(error as Error)?.message}
        onRetry={() => mutate()}
        emptyTitle={categoryFilter ? `Nothing in ${categoryFilter}` : "No products yet"}
        emptyText="Add the first one and it goes live in the shop."
        pagination={totalPages > 1 ? { page, totalPages, onPageChange: setPage } : undefined}
        mobileCard={(p) => (
          <div className="flex items-center gap-3.5">
            {photo(p, "h-20 w-16")}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg">{p.name}</p>
              <p className="mt-1">{price(p)}</p>
              <StatusBadge status={p.stock} className="mt-1.5" />
            </div>
            <span className="shrink-0 [&>span]:flex-col">{actions(p)}</span>
          </div>
        )}
      />
    </div>
  );
}
