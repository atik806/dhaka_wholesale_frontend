"use client";

import { useState, ViewTransition } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { categoryPhotos, type CategoryPeek } from "@/src/lib/category-peek";
import { cn, formatPrice, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";

/** "From ৳130", or the number of designs when the price is not known. */
export function categoryFact(category: Category, peek?: CategoryPeek): string {
  if (peek) return `From ${formatPrice(peek.from)}`;
  return `${category.productCount} ${category.productCount === 1 ? "design" : "designs"}`;
}

/**
 * A category as its photo with a shelf label. Moving a mouse across the tile
 * leafs through photos of what is inside; those load on the first touch of it.
 */
export function CategoryTile({ category, peek, lead = false, sizes }: { category: Category; peek?: CategoryPeek; lead?: boolean; sizes: string }) {
  const photos = categoryPhotos(category, peek);
  const [touched, setTouched] = useState(false);
  const [at, setAt] = useState(0);

  const leaf = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || photos.length < 2) return;
    const box = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    setTouched(true);
    setAt(Math.max(0, Math.min(photos.length - 1, Math.floor(across * photos.length))));
  };

  return (
    <Link
      href={`/shop/${category.slug}`}
      onPointerMove={leaf}
      onPointerLeave={() => setAt(0)}
      className="group relative block h-full overflow-hidden rounded-2xl bg-surface-3 focus-visible:-outline-offset-4"
    >
      <ViewTransition name={`category-${category.id}`} share="photo" default="none">
        <span className="absolute inset-0 overflow-hidden">
          <span className="absolute inset-0 transition-transform duration-[1.2s] ease-soft group-hover:scale-[1.04]">
            <Image src={photos[0] || "/placeholder.svg"} alt="" fill thumb sizes={sizes} placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover" />
            {touched && photos.slice(1).map((photo, i) => (
              <Image key={photo} src={photo} alt="" fill thumb sizes={sizes} loading="eager" className={cn("object-cover transition-opacity duration-300", at === i + 1 ? "opacity-100" : "opacity-0")} />
            ))}
          </span>
        </span>
      </ViewTransition>

      {photos.length > 1 && (
        <span aria-hidden="true" className="absolute inset-x-3 top-3 flex gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [@media(hover:none)]:hidden">
          {photos.map((photo, i) => (
            <span key={photo} className={cn("h-1 flex-1 rounded-full shadow-sm transition-colors duration-300", at === i ? "bg-accent" : "bg-white/75")} />
          ))}
        </span>
      )}

      <span className={cn("absolute bottom-2.5 left-2.5 flex max-w-[calc(100%-1.25rem)] items-center rounded-xl bg-surface shadow-lg", lead ? "gap-3.5 py-3 pl-3.5 pr-5 sm:bottom-4 sm:left-4 sm:py-4 sm:pl-4 sm:pr-6" : "gap-2.5 px-3 py-2 sm:bottom-3 sm:left-3 sm:py-2.5 sm:pr-4")}>
        {/* The hole a price tag hangs from, as on the hero's cards. */}
        <span aria-hidden="true" className={cn("h-2.5 w-2.5 shrink-0 rounded-full bg-brand-deep shadow-[inset_0_1px_2px_rgb(0_0_0/0.5)]", !lead && "max-sm:hidden")} />
        <span className="min-w-0">
          <span className={cn("block font-serif font-semibold leading-tight text-fg", lead ? "text-lg sm:text-2xl" : "text-[15px] sm:text-lg")}>{category.name}</span>
          <span className={cn("tabular mt-0.5 block text-muted", lead ? "text-sm sm:text-[15px]" : "text-[13px]")}>{categoryFact(category, peek)}</span>
        </span>
        {/* The label makes room for the arrow under a mouse or keyboard focus. */}
        <span aria-hidden="true" className="-mr-1 grid grid-cols-[0fr] transition-[grid-template-columns] duration-500 ease-soft group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] [@media(hover:none)]:hidden">
          <span className="overflow-hidden">
            <span className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-fg">
              <ArrowRight className="h-[18px] w-[18px]" />
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}
