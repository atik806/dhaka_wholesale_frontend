"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useWhatsAppNumbers } from "@/src/hooks/useApi";
import {
  formatWhatsAppNumber,
  whatsAppLink,
} from "@/src/lib/whatsapp";
import { cn } from "@/src/lib/utils";

/** WhatsApp's speech-bubble phone mark. */
export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.5h-.01a9.43 9.43 0 0 1-4.8-1.31l-.35-.21-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.45-5.02c0-5.2 4.24-9.44 9.46-9.44 2.53 0 4.9.99 6.69 2.78a9.38 9.38 0 0 1 2.77 6.68c0 5.21-4.24 9.44-9.45 9.44Zm8.05-17.5A11.32 11.32 0 0 0 12.05.67C5.78.67.67 5.77.67 12.04c0 2 .52 3.96 1.52 5.69L.57 23.6l6.02-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.27 0 11.38-5.1 11.38-11.37 0-3.04-1.18-5.89-3.32-8.04Z" />
    </svg>
  );
}

/**
 * Floating WhatsApp button, stacked directly above the Messenger button and
 * hidden on the same pages. One number opens that chat straight away; with
 * several, it opens a small list so the shopper picks who to message. Hidden
 * entirely until an admin adds a number in Site Settings.
 */
export function WhatsAppButton() {
  const pathname = usePathname();
  const { numbers } = useWhatsAppNumbers();
  // The list belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const rootRef = useRef<HTMLDivElement>(null);

  const onProduct = pathname.startsWith("/product/");
  const hideBelowDesktop = pathname === "/cart" || pathname === "/checkout";

  // Close the list on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenOn(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenOn(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (numbers.length === 0) return null;

  const buttonClass = cn(
    "items-center justify-center gap-2 rounded-full bg-[#25d366] text-[#062e16] shadow-lg shadow-black/20 ring-1 ring-white/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1ebe5b] hover:shadow-xl active:scale-95",
    "h-12 w-12 md:w-auto md:px-4 flex",
  );
  const single = numbers.length === 1 ? numbers[0] : null;

  return (
    <div
      ref={rootRef}
      className={cn(
        "fixed right-4 z-30 md:right-6 md:bottom-[5.25rem]",
        hideBelowDesktop ? "hidden lg:block" : "block",
        onProduct
          ? "bottom-[calc(12.25rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(7.75rem+env(safe-area-inset-bottom))]",
      )}
    >
      {single ? (
        <a
          href={whatsAppLink(single.number)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with us on WhatsApp at ${formatWhatsAppNumber(single.number)}`}
          className={buttonClass}
        >
          <WhatsAppIcon className="h-6 w-6 shrink-0" />
          <span className="hidden text-sm font-semibold md:inline">WhatsApp</span>
        </a>
      ) : (
        <>
          {open && (
            <div
              id="whatsapp-numbers-menu"
              className="absolute bottom-full right-0 mb-2 w-64 overflow-hidden rounded-xl border border-line bg-surface text-fg shadow-xl"
            >
              <p className="border-b border-line px-4 py-2.5 text-xs font-semibold text-muted">
                Chat with us on WhatsApp
              </p>
              <ul className="max-h-72 overflow-y-auto py-1">
                {numbers.map((entry) => (
                  <li key={entry.number}>
                    <a
                      href={whatsAppLink(entry.number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-surface-2"
                    >
                      <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25d366]" />
                      <span className="min-w-0">
                        {entry.label && (
                          <span className="block truncate font-medium">{entry.label}</span>
                        )}
                        <span className={cn("block tabular", entry.label && "text-xs text-muted")}>
                          {formatWhatsAppNumber(entry.number)}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="whatsapp-numbers-menu"
            aria-label={open ? "Close WhatsApp numbers" : "Chat with us on WhatsApp"}
            className={buttonClass}
          >
            {open ? (
              <X className="h-6 w-6 shrink-0" />
            ) : (
              <WhatsAppIcon className="h-6 w-6 shrink-0" />
            )}
            <span className="hidden text-sm font-semibold md:inline">WhatsApp</span>
          </button>
        </>
      )}
    </div>
  );
}
