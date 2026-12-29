import Link from "next/link";
import Image from "@/src/components/ui/Image";
import { categoryFact } from "@/src/components/category/CategoryStacks";
import type { CategoryPeeks } from "@/src/lib/category-peek";
import { IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";

/** A row of categories with their photos. It fills the width on wide screens and swipes on phones. */
export function CategoryChips({ categories, peeks = {}, label }: { categories: Category[]; peeks?: CategoryPeeks; label: string }) {
  if (categories.length === 0) return null;
  return (
    <nav aria-label={label} className="scrollbar-none -mx-4 mb-7 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 py-1 sm:-mx-1 sm:scroll-px-1 sm:px-1 lg:gap-3">
      {categories.map((category, i) => (
        <Link
          key={category.id}
          href={`/shop/${category.slug}`}
          style={{ "--d": `${i * 55}ms` } as React.CSSProperties}
          className="enter group flex min-w-max flex-1 snap-start items-center gap-3 rounded-2xl bg-surface p-2 pr-5 shadow-[0_0_0_1px_var(--line)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_var(--accent)]"
        >
          <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface-2 lg:h-16 lg:w-16">
            <Image src={category.image || "/placeholder.svg"} alt="" fill thumb sizes="64px" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover transition-transform duration-700 ease-soft group-hover:scale-[1.15]" />
          </span>
          <span>
            <span className="block whitespace-nowrap font-serif text-base font-semibold leading-tight text-fg">{category.name}</span>
            <span className="tabular mt-0.5 block text-[13px] text-muted">{categoryFact(category, peeks[category.slug])}</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
