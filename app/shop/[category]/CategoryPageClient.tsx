"use client";

import { useState, ViewTransition } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { Words } from "@/src/components/motion/Reveal";
import { Pagination } from "@/src/components/ui/Pagination";
import { IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import { ProductGrid } from "@/src/components/product/ProductGrid";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { Button } from "@/src/components/ui/Button";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ShopSkeleton } from "@/src/components/ui/Skeleton";
import { useCategory, useCategoryTree, useProducts } from "@/src/hooks/useApi";
import { countCategoryProducts, findCategoryInTree } from "@/src/lib/category-tree";
import type { ProductListResult } from "@/src/lib/api";
import type { Category, Product } from "@/src/types/product";

interface CategoryPageProps {
  initialCategory?: Category | null;
  /** First page of products from the server render. */
  initialProducts?: ProductListResult;
}

export function CategoryPageClient({ initialCategory, initialProducts }: CategoryPageProps) {
  const params = useParams();
  const categorySlug = params.category as string;
  return (
    <CategoryPageContent
      key={categorySlug}
      categorySlug={categorySlug}
      initialCategory={initialCategory}
      initialProducts={initialProducts}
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

function CategoryPageContent({
  categorySlug,
  initialCategory,
  initialProducts,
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
          <EmptyState page title="This category did not load" description="The connection dropped on the way. Please try again." actionLabel="Try again" onAction={() => void reloadCategory()} />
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

        <header className="velvet relative mb-7 flex min-h-48 items-end overflow-hidden rounded-2xl sm:mb-9 sm:min-h-64" style={{ "--light-x": "20%" } as React.CSSProperties}>
          {category.image && (
            <ViewTransition name={`category-${category.id}`} share="photo" default="none">
              <span className="absolute inset-y-0 right-0 w-3/5 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_55%)] sm:w-1/2">
                <Image src={category.image} alt="" fill sizes="(max-width: 640px) 60vw, 50vw" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} loading="eager" className="object-cover" />
              </span>
            </ViewTransition>
          )}
          <div className="relative max-w-[70%] p-5 sm:max-w-[56%] sm:p-9">
            <h1 className="text-4xl font-semibold leading-[1.08] text-white sm:text-5xl"><Words now>{category.name}</Words></h1>
            {category.description && <p className="enter mt-2.5 line-clamp-3 max-w-[46ch] text-[15px] leading-relaxed text-white/85 max-sm:hidden" style={{ "--d": "180ms" } as React.CSSProperties}>{category.description}</p>}
            <p className="enter tabular mt-2.5 text-[15px] font-semibold text-accent" style={{ "--d": "240ms" } as React.CSSProperties}>{total} {total === 1 ? "design" : "designs"}</p>
          </div>
        </header>
        {category.description && <p className="mb-7 text-[15px] leading-relaxed text-muted sm:hidden">{category.description}</p>}

        {treeError && (
          <div role="alert" className="mb-6 rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="text-muted">Could not load subcategories.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => void reloadTree()}>Try again</Button>
          </div>
        )}
        {children.length > 0 && (
          <nav aria-label="Subcategories" className="scrollbar-none -mx-4 mb-8 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {children.map((child) => (
              <Link key={child.id} href={`/shop/${child.slug}`} className="group inline-flex h-12 shrink-0 items-center gap-2.5 rounded-full bg-surface pl-1.5 pr-4 text-sm font-semibold text-fg shadow-[0_0_0_1px_var(--line)] transition-shadow hover:shadow-[0_0_0_2px_var(--accent)]">
                <span className="relative h-9 w-9 overflow-hidden rounded-full bg-surface-2">
                  <Image src={child.image || "/placeholder.svg"} alt="" fill thumb sizes="36px" className="object-cover" />
                </span>
                {child.name}
                <span className="tabular font-normal text-muted">{countCategoryProducts(child)}</span>
                <ArrowRight className="h-4 w-4 text-muted transition-transform duration-300 ease-soft group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            ))}
          </nav>
        )}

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
      </div>
    </div>
  );
}
