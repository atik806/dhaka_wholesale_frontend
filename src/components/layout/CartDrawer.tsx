"use client";

import { useState, useEffect, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { CartLine, lineKey } from "@/src/components/cart/CartLine";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { buttonClasses } from "@/src/components/ui/Button";
import { Drawing } from "@/src/components/ui/Drawing";
import { useDialogFocus } from "@/src/hooks/useDialogFocus";
import { EASE_SOFT } from "@/src/lib/motion";
import { formatPrice } from "@/src/lib/utils";
import { useCartStore } from "@/src/store/useCartStore";

export const CartDrawer = memo(function CartDrawer() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const items = useCartStore((s) => s.items);
  const total = items.reduce((sum, item) => sum + (item.product.price || 0) * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-cart", handler);
    return () => window.removeEventListener("open-cart", handler);
  }, []);

  useDialogFocus(open, close, drawerRef);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="fixed inset-0 z-[80] bg-brand-deep/60"
          />
          <motion.div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            tabIndex={-1}
            initial={{ transform: "translateX(100%)" }}
            animate={{ transform: "translateX(0%)" }}
            exit={{ transform: "translateX(100%)", transition: { duration: 0.22, ease: "easeIn" } }}
            transition={{ duration: 0.5, ease: EASE_SOFT }}
            className="fixed inset-y-0 right-0 z-[90] flex w-full max-w-md flex-col bg-surface shadow-xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line py-2.5 pl-5 pr-3">
              <h2 className="flex items-baseline gap-2 text-2xl font-semibold text-fg">
                Your cart
                {count > 0 && <RollingNumber value={String(count)} className="font-sans text-base font-medium tracking-normal text-muted" />}
              </h2>
              <button type="button" onClick={close} aria-label="Close cart" className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition duration-300 ease-soft hover:rotate-90 hover:text-fg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center pb-10 text-center">
                  <div className="pop"><Drawing name="bag" /></div>
                  <p className="mt-5 font-serif text-2xl font-semibold text-fg">Your cart is empty</p>
                  <p className="mt-1.5 max-w-[18rem] text-[15px] text-muted">Products you add to your cart will appear here.</p>
                  <Link href="/shop" onClick={close} className={buttonClasses({ className: "sheen mt-6" })}>Start Shopping</Link>
                </div>
              ) : (
                <ul>
                  <AnimatePresence initial={false}>
                    {items.map((item) => <CartLine key={lineKey(item)} item={item} onNavigate={close} />)}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="shrink-0 space-y-3 border-t border-line px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-10px_28px_hsl(var(--shadow-color)/0.08)]">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-fg">Subtotal</p>
                    <p className="text-[13px] text-muted">Delivery is ৳80 in Dhaka, ৳120 outside</p>
                  </div>
                  <RollingNumber value={formatPrice(total)} className="text-2xl font-bold text-price" />
                </div>
                <Link href="/checkout" onClick={close} className={buttonClasses({ size: "lg", fullWidth: true, className: "sheen group h-14" })}>
                  Go to checkout
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
                </Link>
                <Link href="/cart" onClick={close} className="mx-auto block w-fit py-1 text-sm font-semibold text-link"><span className="link-draw pb-0.5">Open the full cart</span></Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
});
