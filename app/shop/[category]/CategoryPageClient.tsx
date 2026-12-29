"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CategoryChips } from "@/src/components/category/CategoryChips";
import { CategoryHero } from "@/src/components/category/CategoryHero";
import { CategoryTile } from "@/src/components/category/CategoryTile";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import { Pagination } from "@/src/components/ui/Pagination";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Button } from "@/src/components/ui/Button";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ShopSkeleton } from "@/src/components/ui/Skeleton";
import { useCategories, useCategory, useCategoryTree, useProducts } from "@/src/hooks/useApi";
import type { CategoryPeeks } from "@/src/lib/category-peek";
import { countCategoryProducts, findCategoryInTree } from "@/src/lib/category-tree";
import type { ProductListResult } from "@/src/lib/api";
import type { Category, Product } from "@/src/types/product";

interface CategoryPageProps {
  initialCategory?: Category | null;
  /** First page of products from the server render. */
  initialProducts?: ProductListResult;
  peeks?: CategoryPeeks;
}

export function CategoryPageClient({ initialCategory, initialProducts, peeks }: CategoryPageProps) {
  const params = useParams();
  const categorySlug = params.category as string;
  return (
    <CategoryPageContent
      key={categorySlug}
      categorySlug={categorySlug}
      initialCategory={initialCategory}
      initialProducts={initialProducts}
      peeks={peeks}
    />
  );
}

/** A category with a handful of designs carries on into the rest of the shop. */
const SMALL_CATEGORY = 4;

function MoreFromShop({ shown }: { shown: Product[] }) {
  const { data } = useProducts({ limit: 8 });
  const more = (data?.products ?? []).filter((product) => !shown.some((item) => item.id === product.id)).slice(0, 4);
  if (more.length === 0) return null;
  return (
    <section className="mt-14 border-t border-line pt-10">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl font-semibold text-fg sm:text-3xl"><Words>More from the shop</Words></h2>
        <Link href="/shop" className="link-draw pb-0.5 text-[15px] font-semibold text-link">See all products</Link>
      </div>
      <ProductGrid products={more} />
    </section>
  );
}

/** The way on from the end of a category: the ones beside it. */
function OtherCategories({ current, peeks }: { current: Category; peeks: CategoryPeeks }) {
  const { data = [] } = useCategories();
  const others = data.filter((c) => c.id !== current.id && c.parentId === current.parentId).slice(0, 4);
  if (others.length === 0) return null;
  return (
    <section className="mt-14 border-t border-line pt-10">
      <Reveal variant="words"><h2 className="mb-6 text-2xl font-semibold text-fg sm:text-3xl"><Words>Other categories</Words></h2></Reveal>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4">
        {others.map((category, i) => (
          <li key={category.id} className="aspect-[4/5] max-md:last:odd:col-span-2 max-md:last:odd:aspect-[2/1] lg:aspect-square">
            <Reveal variant="curtain" delay={i * 90} className="h-full"><CategoryTile category={category} peek={peeks[category.slug]} sizes="(max-width: 768px) 50vw, 25vw" /></Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CategoryPageContent({
  categorySlug,
  initialCategory,
  initialProducts,
  peeks = {},
}: CategoryPageProps & { categorySlug: string }) {
  const [page, setPage] = useState(1);
  const limit = 12;

  const { data: category, isLoading: catLoading, error: categoryError, mutate: reloadCategory } = useCategory(categorySlug, initialCategory);
  const { data: tree = [], error: treeError, mutate: reloadTree } = useCategoryTree();
  const { data: result, isLoading: prodLoading, error: productError, mutate: reloadProducts } = useProducts(
    { category: categorySlug, page, limit },
    page === 1 ? initialProducts : undefined,
  );

  // SWR reports isLoading during its first revalidation even when server
  // data was passed in, so only treat "no data yet" as loading. Otherwise the
  // server HTML is a skeleton and products wait for a client fetch.
  const loading = catLoading && !category;
  const productsLoading = prodLoading && !result;

  if (loading) {
    return <ShopSkeleton />;
  }

  if (!category) {
    return (
      <div className="container py-10">
        {categoryError ? (
          <EmptyState page title="This category could not be loaded" description="Please check your connection and try again." actionLabel="Try again" onAction={() => void reloadCategory()} />
        ) : (
          <EmptyState drawing="search" page title="Category not found" description="It may have been renamed or removed. Everything we sell is on the shop page." actionLabel="Go to the shop" actionHref="/shop" />
        )}
      </div>
    );
  }

  const children = findCategoryInTree(tree, category.id)?.children ?? [];

  const total = result?.total ?? countCategoryProducts(category);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "Shop", href: "/shop" }, { label: category.name }]} />

        <CategoryHero category={category} total={total} peek={peeks[category.slug]} />
        {category.description && <p className="mb-7 text-[15px] leading-relaxed text-muted sm:hidden">{category.description}</p>}

        {treeError && (
          <div role="alert" className="mb-6 rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="text-muted">Could not load subcategories.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => void reloadTree()}>Try again</Button>
          </div>
        )}
        <CategoryChips categories={children} peeks={peeks} label="Subcategories" />

        <h2 className="sr-only">Products</h2>
        {productsLoading ? <ProductGrid products={[]} loading /> : productError ? (
          <div role="alert" className="rounded-xl border border-line bg-surface p-6 text-center">
            <p className="text-muted">Could not load products. Please try again in a moment.</p>
            <Button variant="outline" className="mt-3" onClick={() => void reloadProducts()}>Try again</Button>
          </div>
        ) : <ProductGrid products={result?.products || []} emptyTitle="Nothing in this category yet" />}

        {!productError && result && (
          <Pagination page={page} totalPages={result.totalPages} onChange={(next) => { setPage(next); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        )}
        {!productError && result && result.total <= SMALL_CATEGORY && <MoreFromShop shown={result.products} />}
        <OtherCategories current={category} peeks={peeks} />
      </div>
    </div>
  );
}
