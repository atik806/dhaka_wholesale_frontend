"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openCart } from "@/src/hooks/useAddToCart";
import { useCartHydrated, useCartStore } from "@/src/store/useCartStore";
import { cn } from "@/src/lib/utils";

/** Items in the cart; 0 until the saved cart has loaded. */
export function useCartCount(): number {
  const hydrated = useCartHydrated();
  const count = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  return hydrated ? count : 0;
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  const label = count > 99 ? "99+" : String(count);
  return (
    <span
      key={label}
      aria-hidden="true"
      className={cn(
        "tabular pointer-events-none absolute flex h-[19px] min-w-[19px] animate-[cart-pop_0.4s_var(--ease-swing)] select-none items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold leading-none text-accent-fg ring-2",
        className,
      )}
    >
      {label}
    </span>
  );
}

/**
 * Cart control in the header. A plain click opens the slide-out cart; opening
 * in a new tab, or clicking on the cart and checkout pages, goes to /cart.
 */
export function CartNavButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const count = useCartCount();
  const pathname = usePathname();
  return (
    <Link
      href="/cart"
      data-cart-target
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || pathname === "/cart" || pathname === "/checkout") return;
        event.preventDefault();
        openCart();
      }}
      className={className}
      aria-label={`Your cart, ${count} ${count === 1 ? "item" : "items"}`}
    >
      <span className="relative flex h-10 w-10 items-center justify-center">
        <ShoppingBag className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
        <CountBadge count={count} className="-right-0.5 top-0 ring-brand-deep" />
      </span>
      {children}
    </Link>
  );
}
