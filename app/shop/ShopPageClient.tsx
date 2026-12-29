"use client";

import { Suspense, useState, useCallback, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { sortOptions, priceRanges } from "@/src/lib/constants";
import { useCategories, useCategoryTree } from "@/src/hooks/useApi";
import { CategoryChips } from "@/src/components/category/CategoryChips";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import {
  ProductFilters,
  countActiveFilters,
} from "@/src/components/product/ProductFilters";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Button } from "@/src/components/ui/Button";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Select } from "@/src/components/ui/Field";
import { Modal } from "@/src/components/ui/Modal";
import { Pagination } from "@/src/components/ui/Pagination";
import { Words } from "@/src/components/motion/Reveal";
import { ShopSkeleton } from "@/src/components/ui/Skeleton";
import { fetchProducts, type ProductListResult } from "@/src/lib/api";
import type { CategoryPeeks } from "@/src/lib/category-peek";
import { navCategories } from "@/src/lib/category-tree";
import { cn } from "@/src/lib/utils";

const ITEMS_PER_PAGE = 12;

/** SWR key of the unfiltered first page, the one the server pre-fetches. */
const DEFAULT_LIST_KEY = "/shop?sort=popular&page=1";

interface ShopPageProps {
  /** Unfiltered first page from the server render. */
  initialProducts?: ProductListResult;
  peeks?: CategoryPeeks;
}

export function ShopPageClient({ initialProducts, peeks }: ShopPageProps) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopPage initialProducts={initialProducts} peeks={peeks} />
    </Suspense>
  );
}

function ShopPage({ initialProducts, peeks }: ShopPageProps) {
  const { data: categories = [] } = useCategories();
  const { data: categoryTree = [] } = useCategoryTree();
  // The filter panel writes slugs into ?categories=; older links used names.
  // Resolve either to the slug for the API and to the name for display.
  const CATEGORY_SLUG: Record<string, string> = useMemo(
    () =>
      Object.fromEntries(
        categories.flatMap((c) => [[c.name, c.slug], [c.slug, c.slug]]),
      ),
    [categories]
  );
  const CATEGORY_NAME: Record<string, string> = useMemo(
    () =>
      Object.fromEntries(
        categories.flatMap((c) => [[c.slug, c.name], [c.name, c.name]]),
      ),
    [categories]
  );
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filterOpen, setFilterOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const categoriesParam = searchParams.get("categories") || "";
  const priceRange = searchParams.get("price") || "all";
  const ratingParam = searchParams.get("rating");
  const sort = searchParams.get("sort") || "popular";
  const page = parseInt(searchParams.get("page") || "1", 10);

  const selectedCategoryNames = useMemo(
    () => (categoriesParam ? categoriesParam.split(",") : []),
    [categoriesParam]
  );

  const filters = useMemo(() => ({
    categories: selectedCategoryNames,
    priceRange,
    rating: ratingParam ? parseInt(ratingParam, 10) : null,
  }), [selectedCategoryNames, priceRange, ratingParam]);

  const categorySlugReady =
    selectedCategoryNames.length !== 1 || Boolean(CATEGORY_SLUG[selectedCategoryNames[0]]);

  const swrKey = useMemo(() => {
    if (!categorySlugReady) return null;
    const parts: string[] = [];
    if (selectedCategoryNames.length === 1) parts.push(`cat=${CATEGORY_SLUG[selectedCategoryNames[0]]}`);
    if (selectedCategoryNames.length > 1) parts.push(`cats=${selectedCategoryNames.join(",")}`);
    if (priceRange !== "all") parts.push(`price=${priceRange}`);
    if (ratingParam) parts.push(`rating=${ratingParam}`);
    parts.push(`sort=${sort}`);
    parts.push(`page=${page}`);
    return `/shop?${parts.join("&")}`;
  }, [selectedCategoryNames, priceRange, ratingParam, sort, page, CATEGORY_SLUG, categorySlugReady]);

  const buildFetchParams = useCallback(() => {
    const params: Record<string, unknown> = {};
    if (priceRange !== "all") {
      const [min, max] = priceRange.split("-").map(Number);
      params.priceMin = min;
      params.priceMax = max;
    }
    if (ratingParam) params.minRating = parseInt(ratingParam, 10);
    params.sort = sort;
    params.page = page;
    params.limit = ITEMS_PER_PAGE;
    if (selectedCategoryNames.length > 1) {
      // Multi-category filtering happens server-side so pagination and
      // totals stay correct. Filtering a single fetched page client-side
      // silently truncated results and broke page counts.
      params.categories = selectedCategoryNames
        .map((name) => CATEGORY_SLUG[name])
        .filter(Boolean);
    } else if (selectedCategoryNames.length === 1) {
      params.category = CATEGORY_SLUG[selectedCategoryNames[0]];
    }
    return params;
  }, [selectedCategoryNames, priceRange, ratingParam, sort, page, CATEGORY_SLUG]);

  const { data, isLoading: listFetching, isValidating, error, mutate } = useSWR(
    swrKey,
    () => {
      const params = buildFetchParams();
      return fetchProducts(params as Parameters<typeof fetchProducts>[0]);
    },
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
      fallbackData: swrKey === DEFAULT_LIST_KEY ? initialProducts : undefined,
    }
  );
  // SWR reports isLoading during its first revalidation even with server
  // data in hand; only treat "no data yet" as loading.
  const isLoading = (listFetching || !categorySlugReady) && !data;

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "all" || (key === "page" && value === "1")) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      const qs = params.toString();
      router.push(`/shop${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [searchParams, router]
  );

  const setFilters = useCallback(
    (newFilters: typeof filters) => {
      const cats = newFilters.categories.length > 0 ? newFilters.categories.join(",") : null;
      updateParams({
        categories: cats,
        price: newFilters.priceRange !== "all" ? newFilters.priceRange : null,
        rating: newFilters.rating ? String(newFilters.rating) : null,
        page: null,
      });
    },
    [updateParams]
  );

  const totalPages = data?.totalPages || 0;
  const safePage = Math.min(page, Math.max(totalPages, 1));
  const products = data?.products || [];
  const total = data?.total || 0;
  const activeFilterCount = countActiveFilters(filters);

  // Applied filters show as removable chips next to the Filters button.
  const filterChips = [
    ...filters.categories.map((name) => ({
      key: `cat-${name}`,
      label: CATEGORY_NAME[name] ?? name,
      remove: () =>
        setFilters({ ...filters, categories: filters.categories.filter((c) => c !== name) }),
    })),
    ...(filters.priceRange !== "all"
      ? [{
          key: "price",
          label: priceRanges.find((r) => r.value === filters.priceRange)?.label ?? filters.priceRange,
          remove: () => setFilters({ ...filters, priceRange: "all" }),
        }]
      : []),
    ...(filters.rating !== null
      ? [{
          key: "rating",
          label: `${filters.rating}★ & up`,
          remove: () => setFilters({ ...filters, rating: null }),
        }]
      : []),
  ];

  const title = selectedCategoryNames.length === 1
    ? CATEGORY_NAME[selectedCategoryNames[0]] ?? "Products"
    : sort === "newest" ? "New arrivals" : "All products";

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "Shop" }]} />

        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 key={title} className="text-4xl font-semibold leading-tight text-fg sm:text-5xl"><Words now>{title}</Words></h1>
            <p aria-live="polite" className="tabular mt-1.5 text-[15px] text-muted">
              {isLoading ? "Loading products" : `${total} ${total === 1 ? "product" : "products"}`}
            </p>
          </div>
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <Button variant="outline" onClick={() => setFilterOpen(true)} className="flex-1 sm:flex-none">
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span key={activeFilterCount} className="pop tabular ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-fg">{activeFilterCount}</span>
              )}
            </Button>
            <div className="min-w-0 flex-[1.4] sm:w-52 sm:flex-none">
              <Select aria-label="Sort products" value={sort} onChange={(e) => updateParams({ sort: e.target.value !== "popular" ? e.target.value : null, page: null })}>
                {sortOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </Select>
            </div>
          </div>
        </div>

        <CategoryChips categories={navCategories(categoryTree)} peeks={peeks} label="Browse by category" />

        {filterChips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {filterChips.map((chip) => (
                <motion.button
                  key={chip.key}
                  layout
                  type="button"
                  onClick={chip.remove}
                  aria-label={`Remove filter ${chip.label}`}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.25 }}
                  className="group inline-flex h-10 items-center gap-1.5 rounded-full bg-picked pl-4 pr-3 text-sm font-medium text-picked-fg"
                >
                  {chip.label}
                  <X className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:rotate-90" />
                </motion.button>
              ))}
            </AnimatePresence>
            {filterChips.length > 1 && (
              <button type="button" onClick={() => setFilters({ categories: [], priceRange: "all", rating: null })} className="link-draw ml-1 pb-0.5 text-sm font-semibold text-link">Clear all</button>
            )}
          </div>
        )}

        <div ref={listRef} className="scroll-mt-36">
          <h2 className="sr-only">Products</h2>
          {isLoading ? (
            <ProductGrid products={[]} loading />
          ) : error && !data ? (
            <EmptyState title="The products could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={() => void mutate()} />
          ) : (
            <div className={cn("transition-opacity duration-300", isValidating && swrKey !== DEFAULT_LIST_KEY && "opacity-60")}>
              <ProductGrid products={products} />
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onChange={(next) => {
                  updateParams({ page: String(next) });
                  listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Modal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filters"
        footer={
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() =>
                setFilters({ categories: [], priceRange: "all", rating: null })
              }
              disabled={activeFilterCount === 0}
            >
              Clear all
            </Button>
            <Button fullWidth className="whitespace-nowrap" onClick={() => setFilterOpen(false)}>
              Show {total} {total === 1 ? "result" : "results"}
            </Button>
          </div>
        }
      >
        <ProductFilters filters={filters} onChange={setFilters} />
      </Modal>
    </div>
  );
}
