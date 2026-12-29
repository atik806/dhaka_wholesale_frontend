"use client";

import { ViewTransition } from "react";
import Link from "next/link";
import Image from "@/src/components/ui/Image";
import { Reveal } from "@/src/components/motion/Reveal";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { categoryPhotos, type CategoryPeek, type CategoryPeeks } from "@/src/lib/category-peek";
import { trackGlint } from "@/src/lib/motion";
import { cn, formatPrice, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";

/** "From ৳130", or the number of designs when the price is not known. */
export function categoryFact(category: Category, peek?: CategoryPeek): string {
  if (peek) return `From ${formatPrice(peek.from)}`;
  return `${category.productCount} ${category.productCount === 1 ? "design" : "designs"}`;
}

/** Stacks per row on phones: three, or two where three would leave one alone. */
const phoneColumns = (count: number) => (count === 2 || count === 4 ? 2 : 3);

/** How far a stack lies from the middle of the group, in stacks: that is where it is dealt from. */
function fromMiddle(i: number, count: number, columns: number) {
  const row = Math.floor(i / columns);
  const inRow = Math.min(columns, count - row * columns);
  return { x: (inRow - 1) / 2 - (i % columns), y: (Math.ceil(count / columns) - 1) / 2 - row };
}

const listClass = (count: number) => cn("mx-auto flex w-full flex-wrap justify-center gap-x-4 gap-y-5 sm:max-w-none sm:flex-nowrap sm:justify-evenly sm:gap-x-6", phoneColumns(count) === 2 ? "max-w-[17rem]" : "max-w-[25rem]");
const stackClass = (count: number) => cn("min-w-0 sm:w-full sm:max-w-[9.5rem]", phoneColumns(count) === 2 ? "w-[calc((100%-1rem)/2)]" : "w-[calc((100%-2rem)/3)]");

function Stack({ category, peek }: { category: Category; peek?: CategoryPeek }) {
  const [front, ...inside] = categoryPhotos(category, peek);
  return (
    <Link href={`/shop/${category.slug}`} className="stack group block rounded-xl text-center">
      <span onPointerMove={trackGlint} className="relative block aspect-[9/10] sm:aspect-[4/5]">
        {["left", "right"].map((side, i) => (
          <span key={side} aria-hidden="true" data-side={side} className="stack-print bg-surface-3">
            {inside[i] && <Image src={inside[i]} alt="" fill thumb sizes="128px" className="object-cover" />}
          </span>
        ))}
        <span className="stack-print stack-front bg-surface-2">
          <ViewTransition name={`category-${category.id}`} share="photo" default="none">
            <span className="absolute inset-0 overflow-hidden rounded-[inherit]">
              <Image src={front || "/placeholder.svg"} alt="" fill thumb sizes="(max-width: 640px) 128px, 152px" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover" />
            </span>
          </ViewTransition>
          <span aria-hidden="true" className="glint" />
          <span aria-hidden="true" className="stack-shine" />
        </span>
      </span>
      <span className="stack-name -mx-2 mt-3 block sm:mx-0 sm:mt-4">
        <span className="block font-serif text-sm font-semibold leading-tight text-fg transition-colors group-hover:text-link sm:text-[17px]">{category.name}</span>
        <span className="tabular mt-1 block text-[13px] text-muted sm:text-sm">{categoryFact(category, peek)}</span>
      </span>
    </Link>
  );
}

/**
 * Categories as small stacks of photo prints. On scroll they are dealt from the
 * middle to their places, fan open once and settle. Hover, focus or a press fans
 * a stack open again, over photos of what is inside. See ".stack" in globals.css.
 */
export function CategoryStacks({ categories, peeks = {} }: { categories: Category[]; peeks?: CategoryPeeks }) {
  const count = categories.length;
  return (
    <Reveal as="ul" variant="deal" className={listClass(count)}>
      {categories.map((category, i) => {
        const phone = fromMiddle(i, count, phoneColumns(count));
        const wide = fromMiddle(i, count, count);
        return (
          <li key={category.id} className={cn("stack-deal", stackClass(count))} style={{ "--i": i, "--px": phone.x, "--py": phone.y, "--wx": wide.x } as React.CSSProperties}>
            <Stack category={category} peek={peeks[category.slug]} />
          </li>
        );
      })}
    </Reveal>
  );
}

export function CategoryStacksSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className={listClass(count)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={stackClass(count)}>
          <Skeleton className="aspect-[9/10] rounded-xl sm:aspect-[4/5]" />
          <Skeleton className="mx-auto mt-4 h-4 w-4/5" />
          <Skeleton className="mx-auto mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
