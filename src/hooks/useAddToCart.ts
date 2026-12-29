"use client";

import { useCallback } from "react";
import { useCartStore } from "@/src/store/useCartStore";
import { useToast } from "@/src/providers/ToastProvider";
import { flyToCart } from "@/src/lib/motion";
import { variantImage } from "@/src/lib/utils";
import type { Product } from "@/src/types/product";

interface AddOptions {
  quantity?: number;
  size?: string;
  color?: string;
  /** Element whose photo flies into the cart. */
  from?: Element | null;
}

/** Opens the slide-out cart from anywhere (CartDrawer listens for this). */
export const openCart = () => window.dispatchEvent(new Event("open-cart"));

/** Adds to the cart with the same feedback everywhere: the photo flies in and a toast links to the cart. */
export function useAddToCart() {
  const addItem = useCartStore((s) => s.addItem);
  const { addToast } = useToast();
  return useCallback(
    (product: Product, { quantity = 1, size = product.variants?.sizes?.[0], color, from }: AddOptions = {}) => {
      const image = variantImage(product, color);
      flyToCart(from, image);
      addItem({ product, quantity, selectedSize: size, selectedColor: color });
      const several = (product.variants?.colors?.length ?? 0) > 1;
      addToast(`${product.name}${color && several ? ` (${color})` : ""} added to cart`, "success", {
        image,
        action: { label: "View cart", onClick: openCart },
      });
    },
    [addItem, addToast],
  );
}
