"use client";

import { useCategories } from "@/src/hooks/useApi";
import { CategoryTile } from "@/src/components/category/CategoryTile";
import { Reveal } from "@/src/components/motion/Reveal";
import { Section, SectionHeader } from "@/src/components/ui/Section";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { cn } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";
import type { CategoryPeeks } from "@/src/lib/category-peek";
import { isOthersCategory } from "@/src/lib/category-priority";

interface FeaturedCategoriesProps {
  /** Server-rendered data so the section paints instantly; SWR revalidates in the background. */
  fallbackData?: Category[];
  peeks?: CategoryPeeks;
}

const BIG = "md:col-span-2 md:row-span-2";
const WIDE = "md:col-span-2";
/** Tile sizes on wide screens by how many categories there are, so two rows always come out full. */
const MOSAIC: Record<number, string[]> = {
  1: ["md:col-span-4 md:row-span-2"],
  2: [BIG, BIG],
  3: [BIG, WIDE, WIDE],
  4: [BIG, WIDE, "", ""],
  5: [BIG, "", "", "", ""],
  6: [BIG, WIDE, "", "", "", ""],
};

/** The shop's categories as one full mosaic of photos: two rows on wide screens, two columns on phones. */
export function FeaturedCategories({ fallbackData, peeks = {} }: FeaturedCategoriesProps) {
  const { data, isLoading } = useCategories(fallbackData);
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

  const count = categories.length || 5;
  const phone = (i: number) => (i === 0 && count % 2 === 1 ? "col-span-2 aspect-[4/3]" : "aspect-[3/4]");
  const wall = cn("grid grid-cols-2 gap-3 md:h-[34rem] md:grid-rows-2 lg:h-[38rem] lg:gap-4", count === 6 ? "md:grid-cols-5" : "md:grid-cols-4");

  return (
    <Section>
      <SectionHeader title="Shop by category" href="/shop" linkLabel="View everything" />
      {categories.length === 0 ? (
        <div className={wall}>
          {MOSAIC[count].map((size, i) => <Skeleton key={i} className={cn("rounded-2xl md:aspect-auto", phone(i), size)} />)}
        </div>
      ) : (
        <ul className={wall}>
          {categories.map((category, i) => {
            const size = MOSAIC[count][i];
            return (
              <li key={category.id} className={cn("min-w-0 md:aspect-auto", phone(i), size)}>
                <Reveal variant="curtain" delay={i * 90} className="h-full">
                  <CategoryTile
                    category={category}
                    peek={peeks[category.slug]}
                    lead={i === 0}
                    sizes={size ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 50vw, 25vw"}
                  />
                </Reveal>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
