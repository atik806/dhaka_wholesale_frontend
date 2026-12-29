"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, X } from "lucide-react";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Button } from "@/src/components/ui/Button";
import { Drawing } from "@/src/components/ui/Drawing";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { Input } from "@/src/components/ui/Input";
import { ShopSkeleton } from "@/src/components/ui/Skeleton";
import { fetchProducts } from "@/src/lib/api";

export default function SearchPageWrapper() {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <SearchPage />
    </Suspense>
  );
}

function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";

  const { data, isLoading, error, mutate } = useSWR(
    query
      ? `/search?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`
      : null,
    () =>
      fetchProducts({
        search: query,
        limit: 48,
        sort: "popular",
        ...(category ? { category } : {}),
      }),
    { revalidateOnFocus: false },
  );

  const loading = Boolean(query) && isLoading;
  const displayResults = query ? (data?.products ?? []) : [];

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "Search" }]} />

        <h1 className="max-w-[24ch] text-4xl font-semibold leading-tight text-fg sm:text-5xl">
          {query ? <>Results for &ldquo;{query}&rdquo;</> : "What are you looking for?"}
        </h1>
        <p aria-live="polite" className="tabular mt-1.5 text-[15px] text-muted">
          {!query ? "Try a name or a type, such as claw clip." : loading ? "Searching" : error ? "" : `${displayResults.length} ${displayResults.length === 1 ? "product" : "products"}`}
        </p>

        <div className="mb-8 mt-6 max-w-xl">
          <SearchQueryInput
            key={query}
            initialQuery={query}
            onSubmit={(value) => {
              const trimmed = value.trim();
              router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
            }}
          />
        </div>

        {!query ? <Drawing name="search" className="mx-auto mt-16" /> : loading ? (
          <ProductGrid products={[]} loading />
        ) : error ? (
          <EmptyState title="Search is not available right now" description="Please check your connection and try again." actionLabel="Try again" onAction={() => void mutate()} />
        ) : displayResults.length > 0 ? (
          <>
            <h2 className="sr-only">Products</h2>
            <ProductGrid products={displayResults} />
          </>
        ) : (
          <EmptyState drawing="search" title="No products found" description="Check the spelling, try a shorter word, or browse the full range." actionLabel="See all products" actionHref="/shop" />
        )}
      </div>
    </div>
  );
}

function SearchQueryInput({
  initialQuery,
  onSubmit,
}: {
  initialQuery: string;
  onSubmit: (value: string) => void;
}) {
  const [localQuery, setLocalQuery] = useState(initialQuery);

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Input
          type="text"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSubmit(localQuery);
          }}
          placeholder="Search products…"
          aria-label="Search products"
          leadingIcon={<Search className="h-4 w-4" />}
          className={localQuery ? "pr-10" : undefined}
          autoFocus={!initialQuery}
        />
        {localQuery && (
          <button
            type="button"
            onClick={() => setLocalQuery("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <Button onClick={() => onSubmit(localQuery)} className="shrink-0">
        Search
      </Button>
    </div>
  );
}
