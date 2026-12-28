"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CartNavButton, useCartCount } from "./CartNavButton";

/**
 * Takes the header cart's place, top right, while the header is scrolled away
 * and there is something in the cart. Phones have Cart in the bottom bar.
 */
export function FloatingCartButton({ visible }: { visible: boolean }) {
  const count = useCartCount();
  return (
    <AnimatePresence>
      {visible && count > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -28, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 380, damping: 24 }}
          className="fixed right-6 top-4 z-40 hidden md:block"
        >
          <CartNavButton className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-deep text-brand-fg shadow-lg ring-1 ring-brand-fg/20 transition duration-200 hover:bg-brand active:scale-95" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
