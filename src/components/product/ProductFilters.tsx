"use client";

import { Star } from "lucide-react";
import { DrawnCheck } from "@/src/components/motion/DrawnCheck";
import { useCategoryTree } from "@/src/hooks/useApi";
import { navCategories } from "@/src/lib/category-tree";
import { priceRanges } from "@/src/lib/constants";
import { cn } from "@/src/lib/utils";

export interface FilterState {
  categories: string[];
  priceRange: string;
  rating: number | null;
}

export function countActiveFilters(filters: FilterState) {
  return (
    filters.categories.length +
    (filters.priceRange !== "all" ? 1 : 0) +
    (filters.rating !== null ? 1 : 0)
  );
}

const pill = (on: boolean) =>
  cn(
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition duration-200 active:scale-95",
    on ? "border-picked bg-picked text-picked-fg" : "border-line-strong bg-surface text-fg hover:border-fg",
  );

/** Category, price and rating as tappable pills. */
export function ProductFilters({ filters, onChange }: { filters: FilterState; onChange: (filters: FilterState) => void }) {
  const { data: tree = [] } = useCategoryTree();
  // Links from other pages may carry a category's name instead of its slug.
  const has = (category: { slug: string; name: string }) => filters.categories.includes(category.slug) || filters.categories.includes(category.name);

  return (
    <div className="space-y-7">
      <FilterGroup title="Category">
        {navCategories(tree).map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={has(category)}
            onClick={() =>
              onChange({
                ...filters,
                categories: has(category)
                  ? filters.categories.filter((value) => value !== category.slug && value !== category.name)
                  : [...filters.categories, category.slug],
              })
            }
            className={pill(has(category))}
          >
            {has(category) && <DrawnCheck />}
            {category.name}
          </button>
        ))}
      </FilterGroup>
      <FilterGroup title="Price">
        {priceRanges.map((range) => (
          <button key={range.value} type="button" aria-pressed={filters.priceRange === range.value} onClick={() => onChange({ ...filters, priceRange: range.value })} className={cn(pill(filters.priceRange === range.value), "tabular")}>
            {range.label}
          </button>
        ))}
      </FilterGroup>
      <FilterGroup title="Customer rating">
        {[null, 4, 3, 2].map((rating) => (
          <button key={rating ?? "any"} type="button" aria-pressed={filters.rating === rating} onClick={() => onChange({ ...filters, rating })} className={pill(filters.rating === rating)}>
            {rating === null ? "Any" : <>{rating}<Star className="h-4 w-4 fill-accent text-accent" aria-hidden="true" />and up</>}
          </button>
        ))}
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <p className="mb-3 text-[15px] font-semibold text-fg">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
