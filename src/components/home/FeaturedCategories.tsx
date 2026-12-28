"use client";

import { useState, ViewTransition } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCategories } from "@/src/hooks/useApi";
import Image from "@/src/components/ui/Image";
import { Reveal } from "@/src/components/motion/Reveal";
import { Section, SectionHeader } from "@/src/components/ui/Section";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { cn, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";
import { isOthersCategory } from "@/src/lib/category-priority";

interface FeaturedCategoriesProps {
  /** Server-rendered data so the section paints instantly; SWR revalidates in the background. */
  fallbackData?: Category[];
}

/**
 * Photo panels that share one row and open under the pointer or keyboard
 * focus. Phones get a two-column mosaic, because there is no hover to open.
 */
export function FeaturedCategories({ fallbackData }: FeaturedCategoriesProps) {
  const { data, isLoading } = useCategories(fallbackData);
  const [open, setOpen] = useState(0);
  // The store's focus lines come first and the "Others" department last.
  // Within each group, lead with categories that have a photo, then the
  // fullest ones, so the homepage never opens on a grey placeholder tile.
  // A department whose own categories are listed would only repeat them.
  const all = data ?? fallbackData ?? [];
  const parents = new Set(all.map((c) => c.parentId).filter(Boolean));
  const leaves = all.filter((c) => !parents.has(c.id));
  const categories = [...(leaves.length ? leaves : all)]
    .sort(
      (a, b) =>
        Number(isOthersCategory(a, all)) - Number(isOthersCategory(b, all)) ||
        Number(Boolean(b.image)) - Number(Boolean(a.image)) ||
        b.productCount - a.productCount,
    )
    .slice(0, 6);

  if (!isLoading && categories.length === 0) return null;

  return (
    <Section>
      <SectionHeader title="Shop by category" href="/shop" linkLabel="View everything" />

      {categories.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 md:flex md:h-[25rem]">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-44 flex-1 rounded-2xl first:col-span-2 md:h-full" />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:flex md:h-[25rem] lg:h-[28rem]">
          {categories.map((category, i) => {
            // With an odd number of tiles the first one takes the full phone row.
            const wide = i === 0 && categories.length % 2 === 1;
            return (
              <li
                key={category.id}
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                className={cn(
                  "min-w-0 transition-[flex-grow] duration-700 ease-soft md:basis-0",
                  wide ? "col-span-2 h-52" : "h-44",
                  "md:h-full",
                  open === i ? "md:grow-[2.6]" : "md:grow",
                )}
              >
                <Reveal variant="curtain" delay={i * 90} className="h-full">
                  <Link href={`/shop/${category.slug}`} className="group relative block h-full overflow-hidden rounded-2xl bg-brand-deep focus-visible:-outline-offset-4">
                    <ViewTransition name={`category-${category.id}`} share="photo" default="none">
                      <span className="absolute inset-0 overflow-hidden">
                        <Image
                          src={category.image || "/placeholder.svg"}
                          alt=""
                          fill
                          placeholder="blur"
                          blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                          sizes="(max-width: 768px) 50vw, 40vw"
                          className={cn("object-cover transition duration-1000 ease-soft group-hover:scale-105", open === i ? "md:brightness-100" : "md:brightness-[0.78]")}
                        />
                      </span>
                    </ViewTransition>
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0b1620]/95 via-[#0b1620]/55 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 lg:p-5">
                      <span className="min-w-0">
                        <span className="block font-serif text-lg font-semibold leading-tight text-white lg:text-xl">{category.name}</span>
                        <span className="tabular mt-1 block text-[13px] text-white/80">
                          {category.productCount} {category.productCount === 1 ? "design" : "designs"}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition duration-500 ease-soft md:flex",
                          open === i ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0",
                        )}
                      >
                        <ArrowRight className="h-5 w-5" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
