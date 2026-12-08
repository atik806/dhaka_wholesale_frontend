import type { Category } from "@/src/types/product";

/**
 * Slug of the catch-all department for lines the store is not focusing on
 * (electronics, gadgets). Its categories are listed after everything else.
 */
export const OTHERS_CATEGORY_SLUG = "others";

/** True for the Others department and every category nested under it. */
export function isOthersCategory(category: Category, all: Category[]): boolean {
  const byId = new Map(all.map((c) => [c.id, c]));
  const seen = new Set<string>();
  let current: Category | undefined = category;
  while (current && !seen.has(current.id)) {
    if (current.slug === OTHERS_CATEGORY_SLUG) return true;
    seen.add(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return false;
}

/**
 * The only department the storefront lists. Shop, search and offers pages
 * show products from this category tree; the Others department is hidden
 * from shoppers but stays fully visible in the admin panel.
 */
export const STORE_DEPARTMENT_SLUG = "fashion-accessories";

/** Unknown counts are treated as stocked, so a missing field never hides a category. */
const forSale = (c: Category) => typeof c.productCount !== "number" || c.productCount > 0;

/** True when a category or any category below it has products for sale. */
function hasProducts(category: Category, all: Category[], seen = new Set<string>()): boolean {
  if (forSale(category)) return true;
  if (seen.has(category.id)) return false;
  seen.add(category.id);
  return all.some((c) => c.parentId === category.id && hasProducts(c, all, seen));
}

/**
 * Categories shoppers may see: everything outside the Others department that
 * has something to buy. Empty categories reappear once a product is added.
 */
export function storeCategories(all: Category[]): Category[] {
  return all.filter((c) => !isOthersCategory(c, all) && hasProducts(c, all));
}

/** Same as storeCategories for a nested tree (Others is a top-level node). */
export function storeCategoryTree(tree: Category[]): Category[] {
  return tree
    .filter((c) => c.slug !== OTHERS_CATEGORY_SLUG)
    .map((c) => (c.children ? { ...c, children: storeCategoryTree(c.children) } : c))
    .filter((c) => forSale(c) || (c.children?.length ?? 0) > 0);
}
