import type { Category, Product, ProductColor } from "@/src/types/product";

/** What a category can show of itself before anyone opens it. */
export interface CategoryPeek {
  /** Lowest normal price. Sale prices are left out: these pages are cached, and a sale can end in between. */
  from: number;
  /** Photos from its products, the ones shoppers have not seen on a product card first. */
  photos: string[];
  /** Every colour its products come in. */
  colors: ProductColor[];
}

/** Keyed by category slug. */
export type CategoryPeeks = Record<string, CategoryPeek>;

const MAX_PHOTOS = 4;

function peek(products: Product[]): CategoryPeek {
  const photos: string[] = [];
  // One photo from each product in turn, with the covers (photo 0) last.
  const longest = Math.max(...products.map((p) => p.images.length));
  for (const at of [...Array.from({ length: longest }, (_, i) => i + 1), 0]) {
    for (const { images } of products) if (images[at] && !photos.includes(images[at])) photos.push(images[at]);
  }
  const colors = new Map<string, ProductColor>();
  for (const { name, hex } of products.flatMap((p) => p.variants?.colors ?? [])) {
    const key = name.trim().toLowerCase();
    if (!colors.has(key)) colors.set(key, { name, hex });
  }
  return { from: Math.min(...products.map((p) => p.basePrice ?? p.price)), photos: photos.slice(0, MAX_PHOTOS), colors: [...colors.values()] };
}

/** A department also covers the products of every category below it. */
export function categoryPeeks(products: Product[], categories: Category[]): CategoryPeeks {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    if (product.stock === "out-of-stock") continue;
    const seen = new Set<string>();
    let category = product.categorySlug ? bySlug.get(product.categorySlug) : undefined;
    while (category && !seen.has(category.slug)) {
      seen.add(category.slug);
      groups.set(category.slug, [...(groups.get(category.slug) ?? []), product]);
      category = category.parentId ? byId.get(category.parentId) : undefined;
    }
  }
  return Object.fromEntries([...groups].map(([slug, items]) => [slug, peek(items)]));
}

/** The category's own photo first, then a look at what is inside. */
export function categoryPhotos(category: Category, inside?: CategoryPeek): string[] {
  return [...new Set([category.image, ...(inside?.photos ?? [])])].filter(Boolean).slice(0, MAX_PHOTOS);
}
