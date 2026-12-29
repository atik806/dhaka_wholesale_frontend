"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useWhatsAppNumbers } from "@/src/hooks/useApi";
import { useScrollingDown } from "@/src/hooks/useScrollingDown";
import { MESSENGER_URL } from "@/src/lib/constants";
import { EASE_SOFT } from "@/src/lib/motion";
import { formatWhatsAppNumber, whatsAppLink } from "@/src/lib/whatsapp";
import { cn } from "@/src/lib/utils";

/** WhatsApp's speech-bubble phone mark. */
export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.5h-.01a9.43 9.43 0 0 1-4.8-1.31l-.35-.21-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.45-5.02c0-5.2 4.24-9.44 9.46-9.44 2.53 0 4.9.99 6.69 2.78a9.38 9.38 0 0 1 2.77 6.68c0 5.21-4.24 9.44-9.45 9.44Zm8.05-17.5A11.32 11.32 0 0 0 12.05.67C5.78.67.67 5.77.67 12.04c0 2 .52 3.96 1.52 5.69L.57 23.6l6.02-1.58a11.36 11.36 0 0 0 5.44 1.39h.01c6.27 0 11.38-5.1 11.38-11.37 0-3.04-1.18-5.89-3.32-8.04Z" />
    </svg>
  );
}

/** Messenger's lightning-bolt chat mark. */
function MessengerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.15.26.35.27.57l.05 1.78c.02.57.6.94 1.12.71l1.98-.87c.17-.08.36-.09.53-.05.91.25 1.88.39 2.91.39 5.64 0 10-4.13 10-9.7S17.64 2 12 2Zm6 7.46-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63Z" />
    </svg>
  );
}

/** "Ask us" link for pages where the floating buttons would be in the way. */
export function AskOnWhatsApp({ children, about, className }: { children: React.ReactNode; /** First message, already typed. */ about?: string; className?: string }) {
  const { numbers } = useWhatsAppNumbers();
  const number = numbers[0]?.number;
  const href = number ? whatsAppLink(number) + (about ? `?text=${encodeURIComponent(about)}` : "") : MESSENGER_URL;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn("group flex w-fit items-center gap-2.5 text-[15px] font-semibold text-fg", className)}>
      {number ? <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#1a9e4b]" /> : <MessengerIcon className="h-5 w-5 shrink-0 text-[#0866ff]" />}
      <span className="link-draw pb-0.5">{children}</span>
    </a>
  );
}

const roundButton =
  "group flex h-12 items-center rounded-full shadow-lg shadow-black/25 transition duration-200 ease-soft active:scale-95";
/** The label slides out on hover or focus, so the resting button covers little of the page. */
const label =
  "max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-300 ease-soft md:group-hover:max-w-32 md:group-hover:pr-4 md:group-hover:opacity-100 md:group-focus-visible:max-w-32 md:group-focus-visible:pr-4 md:group-focus-visible:opacity-100";

/**
 * WhatsApp and Messenger, one tap away on every storefront page. They step
 * aside while the shopper scrolls down and return on scrolling up. Where they
 * would sit on top of the buy buttons (cart, checkout, product pages on phones)
 * the page shows <AskOnWhatsApp> in its text instead.
 */
export function ChatButtons() {
  const pathname = usePathname();
  const { numbers } = useWhatsAppNumbers();
  const scrollingDown = useScrollingDown();
  // The list belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const rootRef = useRef<HTMLDivElement>(null);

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

  const single = numbers.length === 1 ? numbers[0] : null;
  const whatsAppFace = (icon: React.ReactNode) => (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center">{icon}</span>
      <span className={label}>WhatsApp</span>
    </>
  );
  const whatsAppClass = cn(roundButton, "bg-[#25d366] text-[#062e16] hover:bg-[#1ebe5b]");

  return (
    <aside
      ref={rootRef}
      aria-label="Chat with us"
      className={cn(
        "fixed right-4 z-30 flex-col items-end gap-2.5 transition-[translate,opacity] duration-300 ease-soft focus-within:translate-x-0 focus-within:opacity-100 md:bottom-6 md:right-6",
        "bottom-[calc(5rem+env(safe-area-inset-bottom))]",
        pathname === "/cart" || pathname === "/checkout" ? "hidden" : pathname.startsWith("/product/") ? "hidden md:flex" : "flex",
        scrollingDown && !open && "translate-x-20 opacity-0",
      )}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            id="whatsapp-numbers-menu"
            initial={{ opacity: 0, transform: "translateY(14px) scale(0.94)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transform: "translateY(8px) scale(0.97)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.35, ease: EASE_SOFT }}
            className="absolute bottom-full right-0 mb-2.5 w-64 origin-bottom-right overflow-hidden rounded-xl border border-line bg-surface text-fg shadow-xl"
          >
            <p className="border-b border-line px-4 py-2.5 text-[13px] font-semibold">Chat with us on WhatsApp</p>
            <ul className="max-h-72 overflow-y-auto py-1">
              {numbers.map((entry) => (
                <li key={entry.number}>
                  <a href={whatsAppLink(entry.number)} target="_blank" rel="noopener noreferrer" onClick={() => setOpenOn(null)} className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm transition-colors hover:bg-surface-2">
                    <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#1a9e4b]" />
                    <span className="min-w-0">
                      {entry.label && <span className="block truncate font-medium">{entry.label}</span>}
                      <span className={cn("tabular block", entry.label && "text-xs text-muted")}>{formatWhatsAppNumber(entry.number)}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {single ? (
        <a href={whatsAppLink(single.number)} target="_blank" rel="noopener noreferrer" aria-label={`Chat with us on WhatsApp at ${formatWhatsAppNumber(single.number)}`} className={whatsAppClass}>
          {whatsAppFace(<WhatsAppIcon className="h-6 w-6" />)}
        </a>
      ) : numbers.length > 1 ? (
        <button
          type="button"
          onClick={() => setOpenOn(open ? null : pathname)}
          aria-expanded={open}
          aria-controls="whatsapp-numbers-menu"
          aria-label={open ? "Close WhatsApp numbers" : "Chat with us on WhatsApp"}
          className={whatsAppClass}
        >
          {whatsAppFace(open ? <X className="h-6 w-6" /> : <WhatsAppIcon className="h-6 w-6" />)}
        </button>
      ) : null}

      <a href={MESSENGER_URL} target="_blank" rel="noopener noreferrer" aria-label="Chat 24/7 with us on Messenger" className={cn(roundButton, "bg-[#0866ff] text-white hover:bg-[#0756d6]")}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center"><MessengerIcon className="h-6 w-6" /></span>
        <span className={label}>Chat 24/7</span>
      </a>
    </aside>
  );
}
