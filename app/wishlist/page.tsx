"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import type { Product } from "@/src/types/product";
import { useCartStore } from "@/src/store/useCartStore";
import { ProductCard } from "@/src/components/product/ProductCard";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { ProductCardSkeleton } from "@/src/components/ui/Skeleton";
import { fetchProducts } from "@/src/lib/api";

export default function WishlistPage() {
  const wishlistIds = useCartStore((s) => s.wishlistIds);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (wishlistIds.length === 0) {
      return;
    }
    let active = true;
    const controller = new AbortController();
    fetchProducts({ limit: 100, ids: wishlistIds }, controller.signal)
      .then((result) => {
        if (active) {
          setWishlistProducts(result.products.filter((p) => wishlistIds.includes(p.id)));
          setLoading(false);
        }
      })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [wishlistIds]);

  // Un-hearting a card removes it at once, before the list is fetched again.
  const shown = wishlistProducts.filter((product) => wishlistIds.includes(product.id));

  return (
    <div className="min-h-[70vh] bg-canvas">
      <div className="container py-5 sm:py-8">
        <Breadcrumbs items={[{ label: "Wishlist" }]} />
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-4xl font-semibold leading-tight text-fg sm:text-5xl">Wishlist</h1>
            {wishlistIds.length > 0 && <p aria-live="polite" className="tabular mt-1.5 text-[15px] text-muted">{wishlistIds.length} {wishlistIds.length === 1 ? "piece" : "pieces"} saved</p>}
          </div>
          {wishlistIds.length > 0 && <Link href="/shop" className="link-draw pb-0.5 text-sm font-semibold text-link">Keep shopping</Link>}
        </div>

        {wishlistIds.length === 0 ? (
          <EmptyState drawing="heart" title="Nothing saved yet" description="Tap the heart on any product and it waits for you here." actionLabel="Find something you like" actionHref="/shop" />
        ) : !loading && shown.length === 0 ? (
          <EmptyState drawing="heart" title="Your saved items did not load" description="They may have sold out for good. Please try again in a moment." actionLabel="Go to the shop" actionHref="/shop" />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {loading ? (
              Array.from({ length: Math.min(wishlistIds.length, 8) }).map((_, i) => <ProductCardSkeleton key={i} />)
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                {shown.map((product, i) => (
                  <motion.div key={product.id} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.25 }}>
                    <ProductCard product={product} index={i} />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
