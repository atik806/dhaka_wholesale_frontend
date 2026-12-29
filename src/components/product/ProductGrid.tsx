"use client";

import type { Product } from "@/src/types/product";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ProductCardSkeleton } from "@/src/components/ui/Skeleton";

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  /** Said when there is nothing to list. */
  emptyTitle?: string;
}

const gridClasses =
  "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

export function ProductGrid({ products, loading, emptyTitle }: ProductGridProps) {
  if (loading) {
    return (
      <div className={gridClasses}>
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return emptyTitle ? (
      <EmptyState title={emptyTitle} description="There is plenty more in the rest of the shop." actionLabel="See all products" actionHref="/shop" />
    ) : (
      <EmptyState drawing="search" title="No products found" description="Try fewer filters or a different word." />
    );
  }

  return (
    <div className={gridClasses}>
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} index={i} />
      ))}
    </div>
  );
}
