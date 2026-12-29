"use client";

import { useId, useRef } from "react";
import { useDialogFocus } from "@/src/hooks/useDialogFocus";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { EASE_SOFT } from "@/src/lib/motion";
import { cn } from "@/src/lib/utils";
import type { ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useDialogFocus(open, onClose, dialogRef);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-deep/60"
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            aria-label={title ? undefined : "Dialog"}
            tabIndex={-1}
            initial={{ opacity: 0, transform: "translateY(56px) scale(0.97)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(32px) scale(1)", transition: { duration: 0.16 } }}
            transition={{ duration: 0.45, ease: EASE_SOFT }}
            className={cn(
              "relative w-full bg-surface border border-line shadow-xl",
              "rounded-t-3xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden",
              sizes[size],
              className,
            )}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-line shrink-0">
                <div className="min-w-0">
                  {title && <h2 id={titleId} className="text-xl font-semibold text-fg">{title}</h2>}
                  {description && (
                    <p id={descriptionId} className="text-[13px] text-muted mt-0.5">{description}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition duration-300 ease-soft hover:rotate-90 hover:text-fg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            {children && <div className="px-5 sm:px-6 py-5 overflow-y-auto">{children}</div>}
            {footer && (
              <div className="px-5 sm:px-6 py-4 shrink-0 border-t border-line bg-surface pb-[max(1rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
