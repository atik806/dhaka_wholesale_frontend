"use client";

import { motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import Image from "@/src/components/ui/Image";
import { EASE_SOFT } from "@/src/lib/motion";
import { formatPrice, variantImage, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import { useCartStore } from "@/src/store/useCartStore";
import type { CartItem } from "@/src/types/cart";

export const lineKey = (item: CartItem) => `${item.product.id}-${item.selectedSize}-${item.selectedColor}`;

const step = "flex h-10 w-10 items-center justify-center text-fg transition duration-200 hover:bg-surface-2 active:scale-90 disabled:opacity-35";

/** One cart row, shared by the cart page and the slide-out cart. Render it inside <AnimatePresence>. */
export function CartLine({ item, unitPrice = item.product.price, onNavigate }: {
  item: CartItem;
  /** Server-confirmed price, when a quote has one. */
  unitPrice?: number;
  onNavigate?: () => void;
}) {
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const { product, quantity, selectedSize, selectedColor } = item;
  const options = [selectedSize, selectedColor].filter(Boolean).join(", ");
  const atStockLimit = product.stockQuantity !== undefined && quantity >= product.stockQuantity;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, x: -60 }}
      transition={{ duration: 0.38, ease: EASE_SOFT }}
      className="overflow-hidden border-b border-line last:border-b-0"
    >
      <div className="flex gap-4 py-4">
        <Link href={`/product/${product.slug}`} onClick={onNavigate} tabIndex={-1} aria-hidden="true" className="group relative h-28 w-[5.6rem] shrink-0 overflow-hidden rounded-xl bg-surface-2">
          <Image src={variantImage(product, selectedColor)} alt="" fill sizes="90px" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover transition-transform duration-500 ease-soft group-hover:scale-105" />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <Link href={`/product/${product.slug}`} onClick={onNavigate} className="line-clamp-2 text-[15px] font-medium leading-snug text-fg transition-colors hover:text-link">
              {product.name}
            </Link>
            <button
              type="button"
              onClick={() => removeItem(product.id, selectedSize, selectedColor)}
              aria-label={`Remove ${product.name} from cart`}
              className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </div>
          <p className="tabular mt-0.5 text-[13px] text-muted">
            {options && <>{options} · </>}{formatPrice(unitPrice)} each
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-2.5">
            <div role="group" aria-label={`Quantity of ${product.name}`} className="flex items-center overflow-hidden rounded-full border border-line-strong bg-surface">
              <button type="button" onClick={() => updateQuantity(product.id, quantity - 1, selectedSize, selectedColor)} aria-label={`Decrease quantity of ${product.name}`} className={step}>
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span aria-live="polite" className="flex w-7 justify-center text-sm font-bold text-fg"><RollingNumber value={String(quantity)} /></span>
              <button type="button" onClick={() => updateQuantity(product.id, quantity + 1, selectedSize, selectedColor)} disabled={atStockLimit} aria-label={`Increase quantity of ${product.name}`} className={step}>
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <RollingNumber value={formatPrice(unitPrice * quantity)} className="text-base font-bold text-price" />
          </div>
          {atStockLimit && <p className="mt-1.5 text-xs font-medium text-accent-text">That is all we have in stock.</p>}
        </div>
      </div>
    </motion.li>
  );
}
