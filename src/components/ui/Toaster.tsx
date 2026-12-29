"use client";

import { memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { EASE_SOFT } from "@/src/lib/motion";
import { useToast } from "@/src/providers/ToastProvider";

const icons = { success: CheckCircle2, error: XCircle, info: Info };
const accents = { success: "text-success", error: "text-danger", info: "text-info" };

export const Toaster = memo(function Toaster() {
  const { toasts, removeToast } = useToast();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-20 z-[100] flex flex-col gap-2 sm:left-auto sm:w-96 md:top-24"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon = icons[toast.type];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 48, rotate: 2 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              exit={{ opacity: 0, x: 48, transition: { duration: 0.18 } }}
              transition={{ duration: 0.45, ease: EASE_SOFT }}
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5 pl-3 shadow-xl"
            >
              {toast.image ? (
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  <Image src={toast.image} alt="" fill sizes="48px" className="object-cover" />
                </span>
              ) : (
                <Icon className={`pop h-5 w-5 shrink-0 ${accents[toast.type]}`} aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1 py-0.5">
                <p className="line-clamp-3 text-sm font-medium leading-snug text-fg">{toast.message}</p>
                {toast.action && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.action?.onClick();
                      removeToast(toast.id);
                    }}
                    className="link-draw mt-1 pb-0.5 text-sm font-semibold text-link"
                  >
                    {toast.action.label}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss"
                className="flex h-9 w-9 shrink-0 items-center justify-center self-start rounded-md text-subtle transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
});
