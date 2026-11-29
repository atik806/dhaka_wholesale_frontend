"use client";

import { useState, useEffect, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useWhatsAppNumbers } from "@/src/hooks/useApi";
import { cn } from "@/src/lib/utils";

export const ScrollToTop = memo(function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  // Sit above the WhatsApp button when one is showing.
  const hasWhatsApp = useWhatsAppNumbers().numbers.length > 0;

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className={cn(
            hasWhatsApp ? "bottom-[9rem]" : "bottom-24",
            "fixed right-6 z-50 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-surface text-fg border border-line-strong shadow-lg hover:bg-surface-2 hover:border-accent/40 hover:shadow-accent/10 hover:-translate-y-0.5 transition-all duration-200",
          )}
        >
          <ArrowUp className="w-5 h-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
});
