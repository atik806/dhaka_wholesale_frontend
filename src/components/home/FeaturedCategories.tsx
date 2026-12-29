"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCategories } from "@/src/hooks/useApi";
import { CategoryStacks, CategoryStacksSkeleton } from "@/src/components/category/CategoryStacks";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import { Section } from "@/src/components/ui/Section";
import type { Category } from "@/src/types/product";
import type { CategoryPeeks } from "@/src/lib/category-peek";
import { isOthersCategory } from "@/src/lib/category-priority";

interface FeaturedCategoriesProps {
  /** Server-rendered data so the section paints instantly; SWR revalidates in the background. */
  fallbackData?: Category[];
  peeks?: CategoryPeeks;
}

/** The shop's categories in one short band: the heading beside a row of photo stacks. */
export function FeaturedCategories({ fallbackData, peeks = {} }: FeaturedCategoriesProps) {
  const { data, isLoading } = useCategories(fallbackData);
  // The store's focus lines come first and the "Others" department last.
  // Within each group, lead with categories that have a photo, then the
  // fullest ones, so the row never opens on a grey placeholder.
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
    <Section className="overflow-x-clip py-10 sm:py-14">
      <div className="grid items-center gap-x-10 lg:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="mb-6 sm:mb-8 lg:mb-0">
          <Reveal variant="words"><h2 className="text-[1.9rem] font-semibold leading-tight text-fg sm:text-4xl"><Words>Shop by category</Words></h2></Reveal>
          <Link href="/shop" className="group mt-3 hidden items-center gap-1.5 text-sm font-semibold text-link transition-colors hover:text-link-hover lg:inline-flex">
            <span className="link-draw pb-0.5">View everything</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
        {categories.length === 0 ? <CategoryStacksSkeleton /> : <CategoryStacks categories={categories} peeks={peeks} />}
      </div>
    </Section>
  );
}
