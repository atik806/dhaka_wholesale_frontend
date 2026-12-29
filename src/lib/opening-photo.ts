import type { Product } from "@/src/types/product";

/**
 * Products whose own page opens on a different photo than their shop card.
 * The card always shows the cover chosen in the admin. Keyed by product slug;
 * the value is the photo's file name, and it is ignored once that photo is gone.
 */
const OPENS_ON: Record<string, string> = {
  // The card shows one pair of hair bands, the page opens on the whole box.
  "ribbed-hair-bands-assorted-color-box": "1792771279358-b36d7e2a-be83-4184-9eaf-62d8aa0e51bc.webp",
};

/** The product as its own page shows it, with the opening photo first. */
export function withOpeningPhoto<T extends Product | null | undefined>(product: T): T {
  const file = product && OPENS_ON[product.slug];
  const opening = file && product.images.find((image) => image.endsWith(`/${file}`));
  if (!opening) return product;
  return { ...product, images: [opening, ...product.images.filter((image) => image !== opening)] };
}
