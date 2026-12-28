import type { Product } from "@/src/types/product";

/**
 * The product a shopper just tapped. Its loading screen shows this photo, name
 * and price at once, and the photo glides over from the card, while the full
 * page is on its way.
 */
let tapped: Product | null = null;

export const rememberTappedProduct = (product: Product) => {
  tapped = product;
};

export const tappedProduct = (slug: string) => (tapped?.slug === slug ? tapped : null);
