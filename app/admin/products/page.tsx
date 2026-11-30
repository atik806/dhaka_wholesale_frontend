"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import useSWR from "swr";
import Link from "next/link";
import { Plus, Edit, Trash2, Package, AlertTriangle, CheckCircle } from "lucide-react";
import { fetchProducts, fetchCategories } from "@/src/lib/api";
import type { Product, Category } from "@/src/types/product";
import { Button } from "@/src/components/ui/Button";
import { DataTable, type Column } from "@/src/components/admin/DataTable";
import { StatsCard } from "@/src/components/admin/StatsCard";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { formatPrice, safeImage } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import { adminFetcher, fetchAdminProductStockStats } from "@/src/lib/admin-api";
import { useRealtimeInvalidate } from "@/src/hooks/useRealtimeInvalidate";

const PER_PAGE = 10;

export default function AdminProductsPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [stockStats, setStockStats] = useState({ total: 0, lowStock: 0, outOfStock: 0 });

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

  const { data: productsData, isLoading: loading, mutate } = useSWR(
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
      onError: () => addToast("Failed to load products", "error"),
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
  const totalProducts = productsData?.total ?? 0;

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
      "It is removed from the shop and from customers' carts. If it was ever sold or its stock was adjusted, it is archived instead so past orders keep it.",
      { confirmLabel: "Delete", danger: true },
    );
    if (!ok) return;
    try {
      // The backend deletes, or archives a product with order/stock history.
      const res = await adminFetcher<{ message?: string; archived?: boolean }>(`/products/${product.id}`, { method: "DELETE" });
      addToast(res?.data?.message || "Product deleted successfully", "success");
      await refreshAll();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to delete product", "error");
    }
  }, [confirm, addToast, refreshAll]);

  const columns: Column<Product>[] = useMemo(() => [
    {
      key: "image",
      label: "",
      render: (p) => (
        <img
          src={safeImage(p.images)}
          alt={p.name}
          className="w-10 h-10 rounded-lg object-cover"
          onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
        />
      ),
    },
    {
      key: "name",
      label: "Name",
      render: (p) => (
        <div>
          <p className="font-medium text-fg">{p.name}</p>
          <p className="text-xs text-muted">{p.slug}</p>
        </div>
      ),
    },
    {
      key: "price",
      label: "Price",
      render: (p) => (
        <div>
          <p className="font-medium">{formatPrice(p.price)}</p>
          {p.originalPrice && (
            <p className="text-xs text-muted line-through">{formatPrice(p.originalPrice)}</p>
          )}
        </div>
      ),
    },
    {
      key: "stock",
      label: "Stock",
      render: (p) => {
        const labels: Record<string, string> = {
          "in-stock": "In Stock",
          "low-stock": "Low Stock",
          "out-of-stock": "Out of Stock",
        };
        return <StatusBadge status={labels[p.stock] || p.stock} />;
      },
    },
    {
      key: "category",
      label: "Category",
      render: (p) => <span className="text-sm text-muted">{p.category}</span>,
    },
    {
      key: "rating",
      label: "Rating",
      render: (p) => <span className="text-sm">{p.rating > 0 ? `${p.rating} ★` : "—"}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      render: (p) => (
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/products/${p.slug}`}
            className="p-2 rounded-lg border border-line hover:bg-surface-2 transition-colors"
          >
            <Edit className="w-4 h-4 text-muted" />
          </Link>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(p);
            }}
            className="p-2 rounded-lg border border-red-200 dark:border-red-800 hover:bg-danger-soft transition-colors"
          >
            <Trash2 className="w-4 h-4 text-red-500" />
          </button>
        </div>
      ),
    },
  ], [handleDelete]);

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        name: c.name,
        slug: c.slug,
      })),
    [categories],
  );

  return (
    <div>
      {dialog}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold">Products</h1>
          <p className="text-sm text-muted mt-1">{totalProducts} products total</p>
        </div>
        <Link href="/admin/products/new">
          <Button>
            <Plus className="w-4 h-4" />
            Add Product
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatsCard title="Total Products" value={stockStats.total} icon={Package} color="text-blue-500" index={0} />
        <StatsCard title="Low Stock" value={stockStats.lowStock} icon={AlertTriangle} color="text-amber-500" index={1} />
        <StatsCard title="Out of Stock" value={stockStats.outOfStock} icon={CheckCircle} color="text-red-500" index={2} />
      </div>

      {categoryOptions.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleFilterChange("")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              !categoryFilter
                ? "bg-accent text-accent-fg"
                : "bg-zinc-100 dark:bg-zinc-800 text-muted hover:bg-zinc-200 dark:hover:bg-zinc-700"
            }`}
          >
            All
          </button>
          {categoryOptions.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => handleFilterChange(cat.name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === cat.name
                  ? "bg-accent text-accent-fg"
                  : "bg-zinc-100 dark:bg-zinc-800 text-muted hover:bg-zinc-200 dark:hover:bg-zinc-700"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <DataTable
        columns={columns}
        data={products}
        keyExtractor={(p) => p.id}
        searchable
        searchValue={search}
        onSearchChange={handleSearchChange}
        loading={loading}
        pagination={totalPages > 1 ? { page, totalPages, onPageChange: setPage } : undefined}
        mobileCard={(p) => (
          <div className="flex items-start gap-3">
            <img src={safeImage(p.images)} alt={p.name} className="w-12 h-12 rounded-lg object-cover shrink-0" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
            <div className="min-w-0 flex-1">
              <p className="font-medium truncate">{p.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm font-medium">{formatPrice(p.price)}</span>
                <StatusBadge status={{ "in-stock": "In Stock", "low-stock": "Low Stock", "out-of-stock": "Out of Stock" }[p.stock] || p.stock} />
              </div>
              <p className="text-xs text-muted mt-0.5">{p.category}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Link href={`/admin/products/${p.slug}`} className="p-2 rounded-lg hover:bg-surface-2 transition-colors">
                <Edit className="w-4 h-4 text-muted" />
              </Link>
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(p); }}
                className="p-2 rounded-lg hover:bg-danger-soft transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </button>
            </div>
          </div>
        )}
      />
    </div>
  );
}
